/**
 * Dashboard billing page.
 *
 * Shows the current subscription plan, usage statistics,
 * and provides upgrade buttons and access to the Stripe Customer Portal.
 *
 * @module
 */

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { PLANS, getPlanConfig, formatPrice } from "@/lib/stripe/plans";
import type { PlanName } from "@/lib/stripe/plans";
import { BillingClient } from "@/components/dashboard/billing-client";

async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/sign-in");
  }

  const userRecords = await db
    .select({
      id: users.id,
      plan: users.plan,
      messageLimit: users.messageLimit,
      messageCountThisMonth: users.messageCountThisMonth,
      botLimit: users.botLimit,
      stripeCustomerId: users.stripeCustomerId,
      stripeSubscriptionId: users.stripeSubscriptionId,
    })
    .from(users)
    .where(eq(users.authUserId, session.user.id))
    .limit(1);

  if (userRecords.length === 0) {
    redirect("/sign-in");
  }

  return userRecords[0];
}

export default async function BillingPage() {
  const user = await getCurrentUser();
  const currentPlan = getPlanConfig(user.plan);
  const planName = user.plan as PlanName;

  // Build plan data for client component
  const planOptions = (Object.entries(PLANS) as [PlanName, typeof PLANS[PlanName]][]).map(
    ([key, config]) => ({
      key,
      name: config.name,
      priceDisplay: formatPrice(config.priceEurCents),
      priceEurCents: config.priceEurCents,
      messageLimit: config.messageLimit,
      botLimit: config.botLimit === Infinity ? "Unbegrenzt" : String(config.botLimit),
      isCurrent: key === planName,
      features: getFeatures(key),
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Abrechnung</h1>
        <p className="mt-2 text-muted-foreground">
          Verwalten Sie Ihr Abonnement und Ihre Zahlungsinformationen.
        </p>
      </div>

      <BillingClient
        currentPlan={planName}
        currentPlanName={currentPlan.name}
        messageCount={user.messageCountThisMonth}
        messageLimit={user.messageLimit}
        hasStripeCustomer={!!user.stripeCustomerId}
        plans={planOptions}
      />
    </div>
  );
}

function getFeatures(plan: PlanName): string[] {
  switch (plan) {
    case "free":
      return [
        "100 Nachrichten / Monat",
        "1 Bot",
        "Community Support",
        "Orka Branding",
      ];
    case "pro":
      return [
        "5.000 Nachrichten / Monat",
        "5 Bots",
        "E-Mail Support",
        "Kein Branding",
        "Analytics Dashboard",
      ];
    case "business":
      return [
        "25.000 Nachrichten / Monat",
        "Unbegrenzt Bots",
        "Priorit\u00e4ts-Support",
        "Kein Branding",
        "Analytics Dashboard",
        "Eigene Domain",
        "SLA 99,9%",
      ];
  }
}
