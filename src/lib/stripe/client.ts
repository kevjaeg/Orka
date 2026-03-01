/**
 * Stripe client singleton.
 *
 * Uses lazy initialization to avoid errors during Next.js builds
 * when STRIPE_SECRET_KEY is not set.
 *
 * @module
 */

import Stripe from "stripe";

function createStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "STRIPE_SECRET_KEY environment variable is not set. " +
        "Please add it to your .env.local file."
    );
  }

  return new Stripe(secretKey, {
    apiVersion: "2026-02-25.clover",
    typescript: true,
  });
}

/** Lazy-initialized Stripe client singleton. */
let _stripe: Stripe | null = null;

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    if (!_stripe) {
      _stripe = createStripeClient();
    }
    return Reflect.get(_stripe, prop, receiver);
  },
});
