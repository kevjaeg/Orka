/**
 * GET /api/bots/by-slug/[slug] -- Public bot lookup by slug.
 *
 * Returns only public-safe fields. No auth required.
 * Used by the hosted chat page and widget iframe.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { bots } from "@/db/schema";

// Slug must be alphanumeric with hyphens, 1-200 chars
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,198}[a-z0-9]$/;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  try {
    const { slug } = await params;

    // Validate slug format
    if (!slug || (!SLUG_REGEX.test(slug) && !/^[a-z0-9]$/.test(slug))) {
      return NextResponse.json(
        { error: "invalid_slug", details: "Slug must be alphanumeric with hyphens." },
        { status: 404 }
      );
    }

    // Look up bot by slug -- only select public fields
    const [bot] = await db
      .select({
        id: bots.id,
        slug: bots.slug,
        name: bots.name,
        welcomeMessage: bots.welcomeMessage,
        color: bots.widgetColor,
        position: bots.widgetPosition,
        isActive: bots.isActive,
      })
      .from(bots)
      .where(eq(bots.slug, slug))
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
      "[bots/by-slug] GET error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
