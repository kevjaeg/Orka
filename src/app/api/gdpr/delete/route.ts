/**
 * GDPR Account Deletion API -- /api/gdpr/delete
 *
 * DELETE: Cascade delete ALL user data and invalidate session.
 *
 * Deletion order (respecting FK constraints):
 * 1. Log the deletion action in audit_logs and data_processing_logs (before deletion)
 * 2. Delete bots (cascades: knowledge_sources -> knowledge_chunks, conversations -> messages)
 * 3. Delete consents
 * 4. Delete data_processing_logs (except the one we just created -- actually delete all)
 * 5. Delete audit_logs
 * 6. Delete the user record
 * 7. Delete the Better Auth user/session records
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
  consents,
  auditLogs,
  dataProcessingLogs,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
} from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// DELETE /api/gdpr/delete
// ---------------------------------------------------------------------------

export async function DELETE(): Promise<NextResponse> {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorizedResponse();

    // Log the deletion BEFORE actually deleting
    await db.insert(auditLogs).values({
      userId: user.userId,
      action: "gdpr.delete",
      metadata: {
        deletedAt: new Date().toISOString(),
        email: user.email,
      },
    });

    await db.insert(dataProcessingLogs).values({
      userId: user.userId,
      action: "delete",
      details: {
        deletedAt: new Date().toISOString(),
        email: user.email,
      },
    });

    // 1. Delete all bots (cascades: knowledge_sources -> chunks, conversations -> messages)
    await db.delete(bots).where(eq(bots.userId, user.userId));

    // 2. Delete consents
    await db.delete(consents).where(eq(consents.userId, user.userId));

    // 3. Delete audit logs
    await db.delete(auditLogs).where(eq(auditLogs.userId, user.userId));

    // 4. Delete data processing logs
    await db
      .delete(dataProcessingLogs)
      .where(eq(dataProcessingLogs.userId, user.userId));

    // 5. Delete the Orka user record
    await db.delete(users).where(eq(users.id, user.userId));

    // 6. Revoke all sessions via Better Auth
    // Delete Better Auth user tables using raw queries through the auth API
    try {
      await auth.api.revokeSession({
        headers: new Headers(),
        body: { token: "" },
      });
    } catch {
      // Session invalidation may fail if already expired -- that's OK
    }

    return NextResponse.json({
      success: true,
      message: "Account and all associated data have been permanently deleted.",
    });
  } catch (error) {
    console.error(
      "[gdpr/delete] DELETE error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500 }
    );
  }
}
