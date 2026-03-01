/**
 * POST /api/billing/portal
 *
 * Creates a Stripe Customer Portal session for managing subscriptions.
 * Requires authentication and an existing Stripe customer ID.
 *
 * @module
 */

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { stripe } from "@/lib/stripe/client";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
} from "@/lib/api/auth";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function POST() {
  // Auth check
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return unauthorizedResponse();
  }

  // Look up user's Stripe customer ID
  const userRecords = await db
    .select({
      stripeCustomerId: users.stripeCustomerId,
    })
    .from(users)
    .where(eq(users.id, authUser.userId))
    .limit(1);

  if (userRecords.length === 0) {
    return NextResponse.json(
      { error: "User not found." },
      { status: 404 }
    );
  }

  const { stripeCustomerId } = userRecords[0];

  if (!stripeCustomerId) {
    return NextResponse.json(
      { error: "No billing account found. Please upgrade first." },
      { status: 400 }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // Create Customer Portal session
  const portalSession = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${appUrl}/dashboard/billing`,
  });

  return NextResponse.json({ url: portalSession.url });
}
