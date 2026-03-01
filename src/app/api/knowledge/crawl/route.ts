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
import type { crawlAndIngestTask } from "@/trigger/tasks/crawl-and-ingest";

/**
 * POST /api/knowledge/crawl
 *
 * Start a URL crawl-and-ingest pipeline for a bot.
 * Creates a knowledge_source record and triggers the background job.
 *
 * Request body: { botId: string, url: string }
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

  // Parse and validate request body
  let body: { botId?: string; url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { botId, url } = body;

  if (!botId || typeof botId !== "string") {
    return NextResponse.json(
      { error: "botId is required and must be a string." },
      { status: 400 }
    );
  }

  if (!url || typeof url !== "string") {
    return NextResponse.json(
      { error: "url is required and must be a string." },
      { status: 400 }
    );
  }

  // Validate URL format
  try {
    new URL(url);
  } catch {
    return NextResponse.json(
      { error: "Invalid URL format." },
      { status: 400 }
    );
  }

  // Ownership check
  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to add knowledge to this bot."
    );
  }

  // Create knowledge source record
  const [source] = await db
    .insert(knowledgeSources)
    .values({
      botId,
      type: "url",
      name: url,
      url,
      status: "pending",
    })
    .returning({ id: knowledgeSources.id });

  // Trigger the crawl-and-ingest pipeline
  const handle = await tasks.trigger<typeof crawlAndIngestTask>(
    "crawl-and-ingest",
    {
      sourceId: source.id,
      botId,
      url,
    }
  );

  return NextResponse.json(
    {
      sourceId: source.id,
      jobId: handle.id,
    },
    { status: 202 }
  );
}
