import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { knowledgeSources, knowledgeChunks } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";
import { generateEmbedding } from "@/lib/ai/embeddings";

/**
 * POST /api/knowledge/faq
 *
 * Create a new FAQ entry for a bot.
 * Generates an embedding for the combined question + answer text
 * and stores it as a knowledge_source (type='faq') + knowledge_chunk.
 *
 * Request body: { botId: string, question: string, answer: string }
 * Response: { sourceId: string, chunkId: string }
 */
export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return unauthorizedResponse();
  }

  let body: { botId?: string; question?: string; answer?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { botId, question, answer } = body;

  if (!botId || typeof botId !== "string") {
    return NextResponse.json(
      { error: "botId is required." },
      { status: 400 }
    );
  }

  if (!question || typeof question !== "string" || question.trim().length === 0) {
    return NextResponse.json(
      { error: "question is required and must be non-empty." },
      { status: 400 }
    );
  }

  if (!answer || typeof answer !== "string" || answer.trim().length === 0) {
    return NextResponse.json(
      { error: "answer is required and must be non-empty." },
      { status: 400 }
    );
  }

  // Ownership check
  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to add FAQs to this bot."
    );
  }

  // Generate embedding for the combined question + answer
  const combinedText = `${question.trim()} ${answer.trim()}`;
  const embedding = await generateEmbedding(combinedText);

  // Create knowledge_source (type='faq')
  const [source] = await db
    .insert(knowledgeSources)
    .values({
      botId,
      type: "faq",
      name: question.trim().slice(0, 100), // Use question as the name (truncated)
      status: "completed",
      chunkCount: 1,
    })
    .returning({ id: knowledgeSources.id });

  // Create knowledge_chunk with embedding
  const [chunk] = await db
    .insert(knowledgeChunks)
    .values({
      sourceId: source.id,
      botId,
      content: combinedText,
      sectionTitle: question.trim(),
      embedding,
      tokenCount: Math.ceil(combinedText.length / 4),
      chunkIndex: 0,
    })
    .returning({ id: knowledgeChunks.id });

  return NextResponse.json(
    {
      sourceId: source.id,
      chunkId: chunk.id,
      question: question.trim(),
      answer: answer.trim(),
    },
    { status: 201 }
  );
}

/**
 * GET /api/knowledge/faq?botId=...&limit=...&offset=...
 *
 * List all FAQ entries for a bot, ordered by creation date (newest first).
 * Supports pagination with limit/offset.
 *
 * Query params:
 * - botId: string (required)
 * - limit: number (optional, default: 20, max: 100)
 * - offset: number (optional, default: 0)
 */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(request.url);
  const botId = searchParams.get("botId");
  const limitParam = searchParams.get("limit");
  const offsetParam = searchParams.get("offset");

  if (!botId) {
    return NextResponse.json(
      { error: "botId query parameter is required." },
      { status: 400 }
    );
  }

  // Ownership check
  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to view FAQs for this bot."
    );
  }

  const limit = Math.min(Math.max(parseInt(limitParam || "20", 10) || 20, 1), 100);
  const offset = Math.max(parseInt(offsetParam || "0", 10) || 0, 0);

  // Fetch FAQ sources with their chunks
  const faqSources = await db
    .select({
      sourceId: knowledgeSources.id,
      name: knowledgeSources.name,
      createdAt: knowledgeSources.createdAt,
      chunkContent: knowledgeChunks.content,
      chunkId: knowledgeChunks.id,
      sectionTitle: knowledgeChunks.sectionTitle,
    })
    .from(knowledgeSources)
    .innerJoin(
      knowledgeChunks,
      eq(knowledgeSources.id, knowledgeChunks.sourceId)
    )
    .where(
      and(
        eq(knowledgeSources.botId, botId),
        eq(knowledgeSources.type, "faq")
      )
    )
    .orderBy(desc(knowledgeSources.createdAt))
    .limit(limit)
    .offset(offset);

  // Parse the combined text back into question/answer
  const faqs = faqSources.map((faq) => {
    const content = faq.chunkContent;
    const question = faq.sectionTitle || faq.name;
    // The answer is the content minus the question prefix
    const answer = content.startsWith(question)
      ? content.slice(question.length).trim()
      : content;

    return {
      id: faq.sourceId,
      chunkId: faq.chunkId,
      question,
      answer,
      createdAt: faq.createdAt,
    };
  });

  return NextResponse.json({
    faqs,
    pagination: {
      limit,
      offset,
      count: faqs.length,
    },
  });
}

/**
 * DELETE /api/knowledge/faq
 *
 * Delete an FAQ entry (knowledge_source + associated chunks).
 * The cascade FK on knowledge_chunks.source_id handles chunk deletion.
 *
 * Request body: { botId: string, sourceId: string }
 */
export async function DELETE(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return unauthorizedResponse();
  }

  let body: { botId?: string; sourceId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const { botId, sourceId } = body;

  if (!botId || typeof botId !== "string") {
    return NextResponse.json(
      { error: "botId is required." },
      { status: 400 }
    );
  }

  if (!sourceId || typeof sourceId !== "string") {
    return NextResponse.json(
      { error: "sourceId is required." },
      { status: 400 }
    );
  }

  // Ownership check
  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to delete FAQs for this bot."
    );
  }

  // Verify the source belongs to this bot and is an FAQ
  const existingSource = await db
    .select({ id: knowledgeSources.id })
    .from(knowledgeSources)
    .where(
      and(
        eq(knowledgeSources.id, sourceId),
        eq(knowledgeSources.botId, botId),
        eq(knowledgeSources.type, "faq")
      )
    )
    .limit(1);

  if (existingSource.length === 0) {
    return NextResponse.json(
      { error: "FAQ entry not found." },
      { status: 404 }
    );
  }

  // Delete the source -- cascading FK will delete associated chunks
  await db
    .delete(knowledgeSources)
    .where(eq(knowledgeSources.id, sourceId));

  return NextResponse.json({ success: true, deletedSourceId: sourceId });
}
