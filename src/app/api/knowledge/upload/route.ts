import { NextRequest, NextResponse } from "next/server";
import { tasks } from "@trigger.dev/sdk";
import { db } from "@/db";
import { knowledgeSources } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";
import { uploadToR2, generatePdfKey } from "@/lib/storage/r2";
import type { processPdfTask } from "@/trigger/tasks/process-pdf";

/** Maximum allowed PDF file size: 10 MB. */
const MAX_FILE_SIZE = 10 * 1024 * 1024;

/**
 * POST /api/knowledge/upload
 *
 * Upload a PDF file for processing and ingestion into a bot's knowledge base.
 *
 * Accepts multipart/form-data with:
 * - botId: string (form field)
 * - file: PDF file (max 10MB)
 *
 * Pipeline:
 * 1. Validate file (type, size)
 * 2. Upload to Cloudflare R2 (EU)
 * 3. Create knowledge_source record
 * 4. Trigger process-pdf background job
 *
 * Response: { sourceId: string, jobId: string }
 *
 * Requires authentication and bot ownership.
 */
export async function POST(request: NextRequest) {
  // Auth check
  const user = await getAuthenticatedUser();
  if (!user) {
    return unauthorizedResponse();
  }

  // Parse multipart form data
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form data. Expected multipart/form-data." },
      { status: 400 }
    );
  }

  const botId = formData.get("botId") as string | null;
  const file = formData.get("file") as File | null;

  if (!botId || typeof botId !== "string") {
    return NextResponse.json(
      { error: "botId is required." },
      { status: 400 }
    );
  }

  if (!file) {
    return NextResponse.json(
      { error: "file is required. Upload a PDF file." },
      { status: 400 }
    );
  }

  // Validate file type
  if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
    return NextResponse.json(
      { error: "Only PDF files are accepted." },
      { status: 400 }
    );
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      {
        error: `File size exceeds the maximum limit of 10MB. Your file is ${(file.size / (1024 * 1024)).toFixed(1)}MB.`,
      },
      { status: 413 }
    );
  }

  // Ownership check
  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to upload files to this bot."
    );
  }

  // Create knowledge source record first to get the ID
  const [source] = await db
    .insert(knowledgeSources)
    .values({
      botId,
      type: "pdf",
      name: file.name,
      status: "pending",
    })
    .returning({ id: knowledgeSources.id });

  // Generate R2 key and upload
  const fileKey = generatePdfKey(botId, source.id, file.name);
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  try {
    await uploadToR2(fileKey, fileBuffer, "application/pdf");
  } catch (error) {
    // Clean up the source record on upload failure
    const { eq } = await import("drizzle-orm");
    await db
      .delete(knowledgeSources)
      .where(eq(knowledgeSources.id, source.id));

    return NextResponse.json(
      {
        error: `Failed to upload file to storage: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 }
    );
  }

  // Update source with file key
  const { eq } = await import("drizzle-orm");
  await db
    .update(knowledgeSources)
    .set({ fileKey })
    .where(eq(knowledgeSources.id, source.id));

  // Trigger the PDF processing pipeline
  const handle = await tasks.trigger<typeof processPdfTask>("process-pdf", {
    sourceId: source.id,
    botId,
    fileKey,
    filename: file.name,
  });

  return NextResponse.json(
    {
      sourceId: source.id,
      jobId: handle.id,
    },
    { status: 202 }
  );
}
