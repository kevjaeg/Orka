/**
 * Plan definitions for Orka subscription tiers.
 *
 * Central source of truth for plan limits and Stripe price mapping.
 * Referenced by:
 * - Chat endpoint (message limit enforcement)
 * - Bot creation (bot count enforcement)
 * - Dashboard UI (usage display)
 * - Stripe checkout (price ID lookup)
 * - Stripe webhook handler (plan upgrades/downgrades)
 *
 * @module
 */

/** Plan configuration for a subscription tier. */
export interface PlanConfig {
  /** Monthly message limit. */
  readonly messageLimit: number;
  /** Maximum number of bots allowed. */
  readonly botLimit: number;
  /** Display name of the plan. */
  readonly name: string;
  /** Monthly price in Euro cents (0 for free). */
  readonly priceEurCents: number;
  /**
   * Stripe Price ID for this plan.
   * null for the free plan (no Stripe subscription).
   * Replace placeholder values with real Stripe Price IDs from your dashboard.
   */
  readonly stripePriceId: string | null;
}

/** Valid plan names matching the DB enum. */
export type PlanName = "free" | "pro" | "business";

/** Plans that can be purchased via Stripe (excludes free). */
export type PaidPlanName = Exclude<PlanName, "free">;

/**
 * Plan configuration constants.
 *
 * All limits are defined here -- no magic numbers elsewhere in the codebase.
 *
 * IMPORTANT: Replace the stripePriceId values with your real Stripe Price IDs.
 * You can find them in the Stripe Dashboard under Products > Prices.
 * Format: price_xxxxxxxxxxxxxxxxxxxxxxxx
 */
export const PLANS: Record<PlanName, PlanConfig> = {
  free: {
    messageLimit: 100,
    botLimit: 1,
    name: "Free",
    priceEurCents: 0,
    stripePriceId: null,
  },
  pro: {
    messageLimit: 5000,
    botLimit: 5,
    name: "Pro",
    priceEurCents: 4900, // 49 EUR/month
    stripePriceId: "price_REPLACE_WITH_YOUR_PRO_PRICE_ID",
  },
  business: {
    messageLimit: 25000,
    botLimit: Infinity,
    name: "Business",
    priceEurCents: 14900, // 149 EUR/month
    stripePriceId: "price_REPLACE_WITH_YOUR_BUSINESS_PRICE_ID",
  },
} as const;

/**
 * Check if a plan name is valid.
 *
 * @param plan - The plan name string to validate.
 * @returns True if the plan is a valid PlanName.
 */
export function isValidPlan(plan: string): plan is PlanName {
  return plan in PLANS;
}

/**
 * Check if a plan name is a paid plan (pro or business).
 *
 * @param plan - The plan name string to validate.
 * @returns True if the plan is a paid plan.
 */
export function isPaidPlan(plan: string): plan is PaidPlanName {
  return plan === "pro" || plan === "business";
}

/**
 * Get the plan configuration for a given plan name.
 * Falls back to the free plan if the name is not recognized.
 *
 * @param plan - The plan name to look up.
 * @returns The plan configuration.
 */
export function getPlanConfig(plan: string): PlanConfig {
  if (isValidPlan(plan)) {
    return PLANS[plan];
  }
  return PLANS.free;
}

/**
 * Look up a plan by its Stripe Price ID.
 *
 * @param priceId - The Stripe Price ID to look up.
 * @returns The plan name, or null if not found.
 */
export function getPlanByPriceId(priceId: string): PlanName | null {
  for (const [planName, config] of Object.entries(PLANS)) {
    if (config.stripePriceId === priceId) {
      return planName as PlanName;
    }
  }
  return null;
}

/**
 * Format a price in Euro cents as a display string.
 *
 * @param cents - Price in Euro cents.
 * @returns Formatted price string (e.g., "49,00 EUR" or "Kostenlos").
 */
export function formatPrice(cents: number): string {
  if (cents === 0) return "Kostenlos";
  const euros = (cents / 100).toFixed(2).replace(".", ",");
  return `${euros} \u20AC`;
}
