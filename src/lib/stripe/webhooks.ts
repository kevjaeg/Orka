/**
 * Stripe webhook event handlers.
 *
 * Processes incoming Stripe events and updates the database accordingly.
 * Each handler is idempotent -- duplicate events are detected via auditLogs.
 *
 * @module
 */

import type Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, auditLogs } from "@/db/schema";
import { PLANS, getPlanByPriceId } from "@/lib/stripe/plans";
import type { PlanName } from "@/lib/stripe/plans";
import { sendPaymentFailedEmail } from "@/lib/email/resend";
import { stripe } from "@/lib/stripe/client";

/**
 * Check if a Stripe event has already been processed (idempotency).
 *
 * @param eventId - The Stripe event ID to check.
 * @returns True if the event was already processed.
 */
async function isEventProcessed(eventId: string): Promise<boolean> {
  const existing = await db
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(eq(auditLogs.action, `stripe.event.${eventId}`))
    .limit(1);

  return existing.length > 0;
}

/**
 * Mark a Stripe event as processed in the audit log.
 *
 * @param eventId - The Stripe event ID.
 * @param userId - The Orka user ID (if known).
 * @param metadata - Additional metadata to store.
 */
async function markEventProcessed(
  eventId: string,
  userId: string | null,
  metadata: Record<string, unknown>
): Promise<void> {
  await db.insert(auditLogs).values({
    userId: userId,
    action: `stripe.event.${eventId}`,
    metadata: metadata,
  });
}

/**
 * Handle checkout.session.completed event.
 *
 * Updates the user's plan, limits, and Stripe IDs after a successful checkout.
 */
export async function handleCheckoutCompleted(
  event: Stripe.Event
): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const session = event.data.object as Stripe.Checkout.Session;
  const orkaUserId = session.metadata?.orkaUserId;
  const planKey = session.metadata?.plan;

  if (!orkaUserId || !planKey) {
    console.error(
      "[stripe-webhook] checkout.session.completed: missing metadata",
      { sessionId: session.id }
    );
    return;
  }

  const planConfig = PLANS[planKey as PlanName];
  if (!planConfig) {
    console.error("[stripe-webhook] Unknown plan in metadata:", planKey);
    return;
  }

  // Extract subscription ID
  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id ?? null;

  // Extract customer ID
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id ?? null;

  await db
    .update(users)
    .set({
      plan: planKey as PlanName,
      messageLimit: planConfig.messageLimit,
      botLimit: planConfig.botLimit === Infinity ? 999999 : planConfig.botLimit,
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
    })
    .where(eq(users.id, orkaUserId));

  await markEventProcessed(event.id, orkaUserId, {
    type: "checkout.session.completed",
    plan: planKey,
    subscriptionId,
  });
}

/**
 * Handle customer.subscription.updated event.
 *
 * Synchronizes the user's plan when a subscription changes
 * (e.g., upgrade/downgrade via Stripe Customer Portal).
 */
export async function handleSubscriptionUpdated(
  event: Stripe.Event
): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const subscription = event.data.object as Stripe.Subscription;
  const orkaUserId = subscription.metadata?.orkaUserId;

  if (!orkaUserId) {
    console.error(
      "[stripe-webhook] subscription.updated: missing orkaUserId metadata",
      { subscriptionId: subscription.id }
    );
    return;
  }

  // Get the active price ID from the subscription items
  const priceId = subscription.items?.data?.[0]?.price?.id;
  if (!priceId) {
    console.error(
      "[stripe-webhook] subscription.updated: no price ID found",
      { subscriptionId: subscription.id }
    );
    return;
  }

  const planName = getPlanByPriceId(priceId);
  if (!planName) {
    console.error(
      "[stripe-webhook] subscription.updated: unknown price ID",
      { priceId }
    );
    return;
  }

  const planConfig = PLANS[planName];

  await db
    .update(users)
    .set({
      plan: planName,
      messageLimit: planConfig.messageLimit,
      botLimit: planConfig.botLimit === Infinity ? 999999 : planConfig.botLimit,
      stripeSubscriptionId: subscription.id,
    })
    .where(eq(users.id, orkaUserId));

  await markEventProcessed(event.id, orkaUserId, {
    type: "customer.subscription.updated",
    plan: planName,
    priceId,
  });
}

/**
 * Handle customer.subscription.deleted event.
 *
 * Downgrades the user to the free plan when their subscription is cancelled.
 */
export async function handleSubscriptionDeleted(
  event: Stripe.Event
): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const subscription = event.data.object as Stripe.Subscription;
  const orkaUserId = subscription.metadata?.orkaUserId;

  if (!orkaUserId) {
    console.error(
      "[stripe-webhook] subscription.deleted: missing orkaUserId metadata",
      { subscriptionId: subscription.id }
    );
    return;
  }

  await db
    .update(users)
    .set({
      plan: "free",
      messageLimit: PLANS.free.messageLimit,
      botLimit: PLANS.free.botLimit,
      stripeSubscriptionId: null,
    })
    .where(eq(users.id, orkaUserId));

  await markEventProcessed(event.id, orkaUserId, {
    type: "customer.subscription.deleted",
    subscriptionId: subscription.id,
  });
}

/**
 * Handle invoice.payment_failed event.
 *
 * Sends a payment-failed notification email to the customer.
 */
export async function handlePaymentFailed(
  event: Stripe.Event
): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const invoice = event.data.object as Stripe.Invoice;
  const customerId =
    typeof invoice.customer === "string"
      ? invoice.customer
      : invoice.customer?.id ?? null;

  if (!customerId) {
    console.error(
      "[stripe-webhook] invoice.payment_failed: no customer ID",
      { invoiceId: invoice.id }
    );
    return;
  }

  // Look up the user by Stripe customer ID
  const userRecords = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
    })
    .from(users)
    .where(eq(users.stripeCustomerId, customerId))
    .limit(1);

  if (userRecords.length === 0) {
    console.error(
      "[stripe-webhook] invoice.payment_failed: user not found for customer",
      { customerId }
    );
    return;
  }

  const user = userRecords[0];

  // Also try to get the customer name from Stripe
  let customerName = user.name ?? undefined;
  if (!customerName) {
    try {
      const customer = await stripe.customers.retrieve(customerId);
      if (!customer.deleted && customer.name) {
        customerName = customer.name;
      }
    } catch {
      // Ignore -- we'll use a generic greeting
    }
  }

  await sendPaymentFailedEmail(user.email, customerName);

  await markEventProcessed(event.id, user.id, {
    type: "invoice.payment_failed",
    invoiceId: invoice.id,
    customerId,
  });
}
