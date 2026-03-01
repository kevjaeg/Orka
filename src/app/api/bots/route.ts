/**
 * Bot collection API -- /api/bots
 *
 * GET:  List all bots for the authenticated user.
 * POST: Create a new bot with auto-generated slug and plan limit check.
 *
 * Auth required for all operations.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod/v4";

import { db } from "@/db";
import { bots, users, conversations, messages } from "@/db/schema";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
} from "@/lib/api/auth";
import { getPlanConfig } from "@/lib/stripe/plans";
import { generateUniqueSlug } from "@/lib/utils/slug";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const createBotSchema = z.object({
  name: z.string().min(1, "Name ist erforderlich.").max(100, "Name darf maximal 100 Zeichen lang sein."),
});

// ---------------------------------------------------------------------------
// GET /api/bots
// ---------------------------------------------------------------------------

export async function GET(): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    // Fetch all bots for this user with today's message count
    const userBots = await db
      .select()
      .from(bots)
      .where(eq(bots.userId, user.userId))
      .orderBy(desc(bots.createdAt));

    // Get message counts for today per bot
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const messageCounts = await db
      .select({
        botId: conversations.botId,
        count: sql<number>`count(${messages.id})::int`,
      })
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .where(
        sql`${conversations.botId} = ANY(${sql`ARRAY[${sql.join(
          userBots.map((b) => sql`${b.id}::uuid`),
          sql`, `
        )}]`}) AND ${messages.createdAt} >= ${today.toISOString()}`
      )
      .groupBy(conversations.botId);

    const messageCountMap = new Map(
      messageCounts.map((mc) => [mc.botId, mc.count])
    );

    const botsWithStats = userBots.map((bot) => ({
      ...bot,
      messagesToday: messageCountMap.get(bot.id) ?? 0,
    }));

    return NextResponse.json({ bots: botsWithStats });
  } catch (error) {
    console.error(
      "[bots] GET list error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/bots
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    // Parse and validate request body
    const body: unknown = await req.json();
    const parsed = createBotSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "invalid_request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { name } = parsed.data;

    // Get user's current plan and bot count
    const [userRecord] = await db
      .select({
        plan: users.plan,
        botLimit: users.botLimit,
      })
      .from(users)
      .where(eq(users.id, user.userId))
      .limit(1);

    if (!userRecord) {
      return NextResponse.json(
        { error: "user_not_found" },
        { status: 404 }
      );
    }

    const planConfig = getPlanConfig(userRecord.plan);

    // Count existing bots
    const [botCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bots)
      .where(eq(bots.userId, user.userId));

    if (botCount.count >= planConfig.botLimit) {
      return NextResponse.json(
        { error: "bot_limit_reached" },
        { status: 402 }
      );
    }

    // Generate unique slug
    const slug = await generateUniqueSlug(name);

    // Create bot with defaults
    const [newBot] = await db
      .insert(bots)
      .values({
        userId: user.userId,
        name: name.trim(),
        slug,
        systemPrompt: "",
        welcomeMessage: "Hallo! Wie kann ich helfen?",
        model: "mistral-small-latest",
        temperature: 7,
        isActive: true,
      })
      .returning();

    return NextResponse.json(newBot, { status: 201 });
  } catch (error) {
    console.error(
      "[bots] POST error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
