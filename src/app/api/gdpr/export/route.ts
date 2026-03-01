/**
 * GDPR Data Export API -- /api/gdpr/export
 *
 * GET: Export all user data as a JSON download.
 *      Includes: user profile, bots, conversations, messages.
 *      Logs the export action in data_processing_logs.
 *
 * Auth required.
 *
 * @module
 */

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  users,
  bots,
  conversations,
  messages,
  knowledgeSources,
  consents,
  auditLogs,
  dataProcessingLogs,
} from "@/db/schema";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
} from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// GET /api/gdpr/export
// ---------------------------------------------------------------------------

export async function GET(): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    // Log the export action first
    await db.insert(dataProcessingLogs).values({
      userId: user.userId,
      action: "export",
      details: { exportedAt: new Date().toISOString(), requestedBy: user.email },
    });

    // Gather all user data
    const [userData] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        plan: users.plan,
        messageLimit: users.messageLimit,
        messageCountThisMonth: users.messageCountThisMonth,
        botLimit: users.botLimit,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, user.userId))
      .limit(1);

    // Get all bots
    const userBots = await db
      .select({
        id: bots.id,
        name: bots.name,
        slug: bots.slug,
        systemPrompt: bots.systemPrompt,
        welcomeMessage: bots.welcomeMessage,
        model: bots.model,
        widgetColor: bots.widgetColor,
        widgetPosition: bots.widgetPosition,
        isActive: bots.isActive,
        conversationRetentionDays: bots.conversationRetentionDays,
        createdAt: bots.createdAt,
      })
      .from(bots)
      .where(eq(bots.userId, user.userId));

    const botIds = userBots.map((b) => b.id);

    // Get all knowledge sources per bot
    const userSources =
      botIds.length > 0
        ? await db
            .select({
              id: knowledgeSources.id,
              botId: knowledgeSources.botId,
              type: knowledgeSources.type,
              name: knowledgeSources.name,
              url: knowledgeSources.url,
              status: knowledgeSources.status,
              chunkCount: knowledgeSources.chunkCount,
              createdAt: knowledgeSources.createdAt,
            })
            .from(knowledgeSources)
            .where(
              eq(
                knowledgeSources.botId,
                botIds.length === 1 ? botIds[0] : knowledgeSources.botId
              )
            )
        : [];

    // Filter sources to only belong to user's bots
    const filteredSources = userSources.filter((s) =>
      botIds.includes(s.botId)
    );

    // Get all conversations for user's bots
    let userConversations: Array<{
      id: string;
      botId: string;
      sessionId: string;
      messageCount: number;
      lastMessageAt: Date | null;
      createdAt: Date;
    }> = [];

    if (botIds.length > 0) {
      // Fetch conversations for each bot
      const conversationPromises = botIds.map((bid) =>
        db
          .select({
            id: conversations.id,
            botId: conversations.botId,
            sessionId: conversations.sessionId,
            messageCount: conversations.messageCount,
            lastMessageAt: conversations.lastMessageAt,
            createdAt: conversations.createdAt,
          })
          .from(conversations)
          .where(eq(conversations.botId, bid))
      );
      const results = await Promise.all(conversationPromises);
      userConversations = results.flat();
    }

    // Get all messages
    const conversationIds = userConversations.map((c) => c.id);
    let userMessages: Array<{
      id: string;
      conversationId: string;
      role: string;
      content: string;
      createdAt: Date;
    }> = [];

    if (conversationIds.length > 0) {
      const messagePromises = conversationIds.map((cid) =>
        db
          .select({
            id: messages.id,
            conversationId: messages.conversationId,
            role: messages.role,
            content: messages.content,
            createdAt: messages.createdAt,
          })
          .from(messages)
          .where(eq(messages.conversationId, cid))
      );
      const msgResults = await Promise.all(messagePromises);
      userMessages = msgResults.flat();
    }

    // Get consents
    const userConsents = await db
      .select({
        id: consents.id,
        consentType: consents.consentType,
        granted: consents.granted,
        createdAt: consents.createdAt,
      })
      .from(consents)
      .where(eq(consents.userId, user.userId));

    // Get audit logs
    const userAuditLogs = await db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(eq(auditLogs.userId, user.userId));

    // Build export payload
    const exportData = {
      exportedAt: new Date().toISOString(),
      user: userData,
      bots: userBots,
      knowledgeSources: filteredSources,
      conversations: userConversations,
      messages: userMessages,
      consents: userConsents,
      auditLogs: userAuditLogs,
    };

    // Return as JSON download
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="orka-data-export-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (error) {
    console.error(
      "[gdpr/export] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
