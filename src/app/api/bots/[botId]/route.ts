/**
 * Bot CRUD API -- /api/bots/[botId]
 *
 * GET:    Read a single bot (owner only).
 * PATCH:  Partial update of bot configuration (owner only).
 * DELETE: Cascade delete bot and all related data (owner only).
 *
 * Auth required for all operations.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

import { db } from "@/db";
import { bots } from "@/db/schema";
import {
  getAuthenticatedUser,
  verifyBotOwnership,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const patchBotSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  systemPrompt: z.string().max(2000).optional(),
  welcomeMessage: z.string().max(500).optional(),
  model: z.string().max(100).optional(),
  temperature: z.number().int().min(0).max(10).optional(),
  widgetColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Ungültiger Hex-Farbwert.")
    .optional(),
  widgetPosition: z.enum(["bottom-right", "bottom-left"]).optional(),
  isActive: z.boolean().optional(),
  conversationRetentionDays: z.number().int().min(30).max(365).optional(),
});

// ---------------------------------------------------------------------------
// Route params type
// ---------------------------------------------------------------------------

type RouteParams = { params: Promise<{ botId: string }> };

// ---------------------------------------------------------------------------
// GET /api/bots/[botId]
// ---------------------------------------------------------------------------

export async function GET(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    const { botId } = await params;

    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const isOwner = await verifyBotOwnership(user.userId, botId);
    if (!isOwner) return forbiddenResponse();

    const [bot] = await db
      .select()
      .from(bots)
      .where(eq(bots.id, botId))
      .limit(1);

    if (!bot) {
      return NextResponse.json(
        { error: "bot_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json(bot);
  } catch (error) {
    console.error(
      "[bots] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/bots/[botId]
// ---------------------------------------------------------------------------

export async function PATCH(
  req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    const { botId } = await params;

    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const isOwner = await verifyBotOwnership(user.userId, botId);
    if (!isOwner) return forbiddenResponse();

    // Parse and validate request body
    const body: unknown = await req.json();
    const parsed = patchBotSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "invalid_request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updates = parsed.data;

    // Only update fields that were provided
    const updateFields: Record<string, unknown> = {};
    if (updates.name !== undefined) {
      updateFields.name = updates.name;
    }
    if (updates.systemPrompt !== undefined) {
      updateFields.systemPrompt = updates.systemPrompt;
    }
    if (updates.welcomeMessage !== undefined) {
      updateFields.welcomeMessage = updates.welcomeMessage;
    }
    if (updates.model !== undefined) {
      updateFields.model = updates.model;
    }
    if (updates.temperature !== undefined) {
      updateFields.temperature = updates.temperature;
    }
    if (updates.widgetColor !== undefined) {
      updateFields.widgetColor = updates.widgetColor;
    }
    if (updates.widgetPosition !== undefined) {
      updateFields.widgetPosition = updates.widgetPosition;
    }
    if (updates.isActive !== undefined) {
      updateFields.isActive = updates.isActive;
    }
    if (updates.conversationRetentionDays !== undefined) {
      updateFields.conversationRetentionDays =
        updates.conversationRetentionDays;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: "no_fields_to_update" },
        { status: 400 }
      );
    }

    const [updatedBot] = await db
      .update(bots)
      .set(updateFields)
      .where(eq(bots.id, botId))
      .returning();

    if (!updatedBot) {
      return NextResponse.json(
        { error: "bot_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedBot);
  } catch (error) {
    console.error(
      "[bots] PATCH error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/bots/[botId]
// ---------------------------------------------------------------------------

/**
 * Delete a bot and all related data.
 *
 * Cascade deletion is handled by database foreign key constraints:
 * - bots -> knowledge_sources -> knowledge_chunks (ON DELETE CASCADE)
 * - bots -> conversations -> messages (ON DELETE CASCADE)
 *
 * The database FK cascades handle all child table cleanup automatically.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    const { botId } = await params;

    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    const isOwner = await verifyBotOwnership(user.userId, botId);
    if (!isOwner) return forbiddenResponse();

    // Delete the bot -- FK cascades handle related records
    const [deletedBot] = await db
      .delete(bots)
      .where(eq(bots.id, botId))
      .returning({ id: bots.id, name: bots.name });

    if (!deletedBot) {
      return NextResponse.json(
        { error: "bot_not_found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      deletedBotId: deletedBot.id,
      deletedBotName: deletedBot.name,
    });
  } catch (error) {
    console.error(
      "[bots] DELETE error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
