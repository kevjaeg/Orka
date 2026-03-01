/**
 * Slug generation utility for bots.
 *
 * Generates URL-safe kebab-case slugs from bot names with
 * collision avoidance by appending numeric suffixes.
 *
 * @module
 */

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bots } from "@/db/schema";

/**
 * Convert a name string to a URL-safe kebab-case slug.
 *
 * - Lowercases the string
 * - Replaces German umlauts (ae, oe, ue, ss)
 * - Strips non-alphanumeric characters (except hyphens)
 * - Collapses multiple hyphens
 * - Trims leading/trailing hyphens
 *
 * @param name - The human-readable name to slugify.
 * @returns A URL-safe slug string.
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Generate a unique slug for a new bot.
 *
 * Creates a base slug from the name, then checks for collisions
 * in the database. Appends -2, -3, etc. if the slug already exists.
 *
 * @param name - The bot name to generate a slug from.
 * @returns A unique slug string that does not exist in the bots table.
 */
export async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = slugify(name);

  if (!baseSlug) {
    // Fallback for names that produce empty slugs (e.g., only special chars)
    const fallback = `bot-${Date.now()}`;
    return fallback;
  }

  // Check if base slug is available
  const existing = await db
    .select({ slug: bots.slug })
    .from(bots)
    .where(eq(bots.slug, baseSlug))
    .limit(1);

  if (existing.length === 0) {
    return baseSlug;
  }

  // Find the next available suffix
  let suffix = 2;
  while (suffix < 1000) {
    const candidate = `${baseSlug}-${suffix}`;
    const collision = await db
      .select({ slug: bots.slug })
      .from(bots)
      .where(eq(bots.slug, candidate))
      .limit(1);

    if (collision.length === 0) {
      return candidate;
    }
    suffix++;
  }

  // Extremely unlikely fallback
  return `${baseSlug}-${Date.now()}`;
}
