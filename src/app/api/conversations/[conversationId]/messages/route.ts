/**
 * Conversation messages API -- /api/conversations/[conversationId]/messages
 *
 * GET: Fetch all messages for a conversation in chronological order.
 *
 * Auth + bot ownership required (verified via the conversation's bot).
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq, asc } from "drizzle-orm";

import { db } from "@/db";
import { conversations, messages, bots } from "@/db/schema";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";

type RouteParams = { params: Promise<{ conversationId: string }> };

// ---------------------------------------------------------------------------
// GET /api/conversations/[conversationId]/messages
// ---------------------------------------------------------------------------

export async function GET(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    const { conversationId } = await params;

    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    // Fetch the conversation to verify ownership
    const [conversation] = await db
      .select({
        id: conversations.id,
        botId: conversations.botId,
      })
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    if (!conversation) {
      return NextResponse.json(
        { error: "conversation_not_found" },
        { status: 404 }
      );
    }

    // Verify bot ownership
    const [bot] = await db
      .select({ userId: bots.userId })
      .from(bots)
      .where(eq(bots.id, conversation.botId))
      .limit(1);

    if (!bot || bot.userId !== user.userId) {
      return forbiddenResponse();
    }

    // Fetch all messages chronologically
    const conversationMessages = await db
      .select({
        id: messages.id,
        role: messages.role,
        content: messages.content,
        sources: messages.sources,
        latencyMs: messages.latencyMs,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt));

    return NextResponse.json({ messages: conversationMessages });
  } catch (error) {
    console.error(
      "[conversations/messages] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
