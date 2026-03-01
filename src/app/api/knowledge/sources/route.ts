import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { knowledgeSources } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";

/**
 * GET /api/knowledge/sources?botId=...
 *
 * List all knowledge sources for a bot, ordered by creation date (newest first).
 * Used by the frontend to display source status and poll for updates.
 *
 * Requires authentication and bot ownership.
 */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(request.url);
  const botId = searchParams.get("botId");

  if (!botId) {
    return NextResponse.json(
      { error: "botId query parameter is required." },
      { status: 400 }
    );
  }

  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to view knowledge sources for this bot."
    );
  }

  const sources = await db
    .select()
    .from(knowledgeSources)
    .where(eq(knowledgeSources.botId, botId))
    .orderBy(desc(knowledgeSources.createdAt));

  return NextResponse.json({ sources });
}

/**
 * DELETE /api/knowledge/sources
 *
 * Delete a knowledge source and all its associated chunks (cascade).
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

  const isOwner = await verifyBotOwnership(user.userId, botId);
  if (!isOwner) {
    return forbiddenResponse(
      "You do not have permission to delete knowledge sources for this bot."
    );
  }

  const existing = await db
    .select({ id: knowledgeSources.id })
    .from(knowledgeSources)
    .where(
      and(
        eq(knowledgeSources.id, sourceId),
        eq(knowledgeSources.botId, botId)
      )
    )
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json(
      { error: "Knowledge source not found." },
      { status: 404 }
    );
  }

  await db
    .delete(knowledgeSources)
    .where(eq(knowledgeSources.id, sourceId));

  return NextResponse.json({ success: true, deletedSourceId: sourceId });
}
