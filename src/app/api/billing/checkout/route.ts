/**
 * POST /api/billing/checkout
 *
 * Creates a Stripe Checkout Session for upgrading to a paid plan.
 * Requires authentication. Returns the Stripe Checkout URL for redirect.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { stripe } from "@/lib/stripe/client";
import { PLANS, isPaidPlan } from "@/lib/stripe/plans";
import type { PaidPlanName } from "@/lib/stripe/plans";
import {
  getAuthenticatedUser,
  unauthorizedResponse,
} from "@/lib/api/auth";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function POST(request: NextRequest) {
  // Auth check
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return unauthorizedResponse();
  }

  // Parse and validate request body
  let body: { plan?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const { plan } = body;
  if (!plan || !isPaidPlan(plan)) {
    return NextResponse.json(
      { error: "Invalid plan. Must be 'pro' or 'business'." },
      { status: 400 }
    );
  }

  const planConfig = PLANS[plan as PaidPlanName];
  if (!planConfig.stripePriceId) {
    return NextResponse.json(
      { error: "Plan does not have a configured Stripe Price ID." },
      { status: 500 }
    );
  }

  // Look up the full user record for stripeCustomerId
  const userRecords = await db
    .select({
      id: users.id,
      email: users.email,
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

  const user = userRecords[0];
  let customerId = user.stripeCustomerId;

  // Create or retrieve Stripe customer
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: {
        orkaUserId: user.id,
      },
    });
    customerId = customer.id;

    // Store the Stripe customer ID
    await db
      .update(users)
      .set({ stripeCustomerId: customerId })
      .where(eq(users.id, user.id));
  }

  // Build success and cancel URLs
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const successUrl = `${appUrl}/dashboard?upgrade=success`;
  const cancelUrl = `${appUrl}/dashboard/billing`;

  // Create Checkout Session
  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [
      {
        price: planConfig.stripePriceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      orkaUserId: user.id,
      plan: plan,
    },
    subscription_data: {
      metadata: {
        orkaUserId: user.id,
        plan: plan,
      },
    },
  });

  if (!checkoutSession.url) {
    return NextResponse.json(
      { error: "Failed to create checkout session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: checkoutSession.url });
}
