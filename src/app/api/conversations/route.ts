/**
 * Conversations API -- /api/conversations
 *
 * GET: List conversations for a bot with cursor-based pagination.
 *      Sorted by lastMessageAt DESC.
 *
 * Auth + bot ownership required.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc, lt } from "drizzle-orm";

import { db } from "@/db";
import { conversations } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// GET /api/conversations?botId=...&cursor=...&limit=20
// ---------------------------------------------------------------------------

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const botId = searchParams.get("botId");
    const cursor = searchParams.get("cursor");
    const limitParam = searchParams.get("limit");

    if (!botId) {
      return NextResponse.json(
        { error: "botId query parameter is required." },
        { status: 400 }
      );
    }

    // Ownership check
    const isOwner = await verifyBotOwnership(user.userId, botId);
    if (!isOwner) return forbiddenResponse();

    const limit = Math.min(
      Math.max(parseInt(limitParam || "20", 10) || 20, 1),
      50
    );

    // Build conditions
    const conditions = [eq(conversations.botId, botId)];

    if (cursor) {
      conditions.push(
        lt(conversations.lastMessageAt, new Date(cursor))
      );
    }

    const results = await db
      .select({
        id: conversations.id,
        sessionId: conversations.sessionId,
        messageCount: conversations.messageCount,
        lastMessageAt: conversations.lastMessageAt,
        createdAt: conversations.createdAt,
      })
      .from(conversations)
      .where(and(...conditions))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(limit + 1);

    const hasMore = results.length > limit;
    const items = hasMore ? results.slice(0, limit) : results;
    const nextCursor =
      hasMore && items.length > 0
        ? (items[items.length - 1].lastMessageAt?.toISOString() ?? null)
        : null;

    return NextResponse.json({
      conversations: items,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    console.error(
      "[conversations] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
