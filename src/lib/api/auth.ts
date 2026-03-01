/**
 * API route authentication and authorization helpers.
 *
 * Provides functions to verify user sessions and check bot ownership
 * for protected API endpoints.
 *
 * @module
 */

import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users, bots } from "@/db/schema";

/** Authenticated user info returned from session verification. */
export interface AuthenticatedUser {
  /** Better Auth user ID. */
  authUserId: string;
  /** Orka application user ID (UUID). */
  userId: string;
  /** User email address. */
  email: string;
}

/**
 * Verify the current request has a valid session and return the authenticated user.
 *
 * @returns The authenticated user info, or null if not authenticated.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  // Look up the Orka user record by the Better Auth user ID
  const orkaUser = await db
    .select({
      id: users.id,
      email: users.email,
    })
    .from(users)
    .where(eq(users.authUserId, session.user.id))
    .limit(1);

  if (orkaUser.length === 0) {
    return null;
  }

  return {
    authUserId: session.user.id,
    userId: orkaUser[0].id,
    email: orkaUser[0].email,
  };
}

/**
 * Verify that the authenticated user owns the specified bot.
 *
 * @param userId - The Orka user ID to check ownership for.
 * @param botId - The bot ID to verify ownership of.
 * @returns True if the user owns the bot, false otherwise.
 */
export async function verifyBotOwnership(
  userId: string,
  botId: string
): Promise<boolean> {
  const result = await db
    .select({ id: bots.id })
    .from(bots)
    .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
    .limit(1);

  return result.length > 0;
}

/**
 * Standard 401 Unauthorized response.
 */
export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Authentication required. Please sign in." },
    { status: 401 }
  );
}

/**
 * Standard 403 Forbidden response.
 */
export function forbiddenResponse(message?: string) {
  return NextResponse.json(
    {
      error:
        message || "You do not have permission to access this resource.",
    },
    { status: 403 }
  );
}
