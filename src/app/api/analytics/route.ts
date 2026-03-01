/**
 * Analytics API -- /api/analytics
 *
 * GET: Aggregated metrics for a bot over a time period.
 *      Returns daily message counts, total messages, unique sessions,
 *      and average messages per session.
 *
 * Auth + bot ownership required.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq, and, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// Valid periods
// ---------------------------------------------------------------------------

const VALID_PERIODS = ["7d", "30d"] as const;
type Period = (typeof VALID_PERIODS)[number];

function isValidPeriod(value: string): value is Period {
  return VALID_PERIODS.includes(value as Period);
}

function getPeriodDays(period: Period): number {
  return period === "7d" ? 7 : 30;
}

// ---------------------------------------------------------------------------
// GET /api/analytics?botId=...&period=7d
// ---------------------------------------------------------------------------

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const botId = searchParams.get("botId");
    const periodParam = searchParams.get("period") || "7d";

    if (!botId) {
      return NextResponse.json(
        { error: "botId query parameter is required." },
        { status: 400 }
      );
    }

    if (!isValidPeriod(periodParam)) {
      return NextResponse.json(
        { error: "Invalid period. Use 7d or 30d." },
        { status: 400 }
      );
    }

    // Ownership check
    const isOwner = await verifyBotOwnership(user.userId, botId);
    if (!isOwner) return forbiddenResponse();

    const days = getPeriodDays(periodParam);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Daily message counts -- uses index on messages.createdAt
    const dailyCounts = await db
      .select({
        day: sql<string>`DATE(${messages.createdAt})::text`,
        count: sql<number>`count(*)::int`,
      })
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .where(
        and(
          eq(conversations.botId, botId),
          gte(messages.createdAt, startDate)
        )
      )
      .groupBy(sql`DATE(${messages.createdAt})`)
      .orderBy(sql`DATE(${messages.createdAt})`);

    // Total messages in period
    const [totalResult] = await db
      .select({
        totalMessages: sql<number>`count(*)::int`,
      })
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .where(
        and(
          eq(conversations.botId, botId),
          gte(messages.createdAt, startDate)
        )
      );

    // Unique sessions in period
    const [sessionsResult] = await db
      .select({
        uniqueSessions: sql<number>`count(DISTINCT ${conversations.sessionId})::int`,
      })
      .from(conversations)
      .where(
        and(
          eq(conversations.botId, botId),
          gte(conversations.createdAt, startDate)
        )
      );

    const totalMessages = totalResult?.totalMessages ?? 0;
    const uniqueSessions = sessionsResult?.uniqueSessions ?? 0;
    const avgPerSession =
      uniqueSessions > 0
        ? Math.round((totalMessages / uniqueSessions) * 10) / 10
        : 0;

    // Fill in missing days with 0 counts
    const filledDays: Array<{ day: string; count: number }> = [];
    const countMap = new Map(dailyCounts.map((d) => [d.day, d.count]));

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStr = date.toISOString().split("T")[0];
      filledDays.push({
        day: dayStr,
        count: countMap.get(dayStr) ?? 0,
      });
    }

    return NextResponse.json({
      period: periodParam,
      dailyCounts: filledDays,
      totalMessages,
      uniqueSessions,
      avgMessagesPerSession: avgPerSession,
    });
  } catch (error) {
    console.error(
      "[analytics] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
