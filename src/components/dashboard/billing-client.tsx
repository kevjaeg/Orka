/**
 * Client-side billing UI with upgrade buttons and portal access.
 *
 * @module
 */

"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Check } from "lucide-react";
import type { PlanName } from "@/lib/stripe/plans";

interface PlanOption {
  key: PlanName;
  name: string;
  priceDisplay: string;
  priceEurCents: number;
  messageLimit: number;
  botLimit: string;
  isCurrent: boolean;
  features: string[];
}

interface BillingClientProps {
  currentPlan: PlanName;
  currentPlanName: string;
  messageCount: number;
  messageLimit: number;
  hasStripeCustomer: boolean;
  plans: PlanOption[];
}

export function BillingClient({
  currentPlan,
  currentPlanName,
  messageCount,
  messageLimit,
  hasStripeCustomer,
  plans,
}: BillingClientProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const usagePercent = messageLimit > 0
    ? Math.min(100, Math.round((messageCount / messageLimit) * 100))
    : 0;

  async function handleUpgrade(plan: PlanName) {
    if (plan === "free") return;

    setLoading(plan);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Checkout konnte nicht gestartet werden.");
      }

      const { url } = await res.json();
      window.location.href = url;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Ein Fehler ist aufgetreten."
      );
      setLoading(null);
    }
  }

  async function handleManageSubscription() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(
          data.error || "Portal konnte nicht ge\u00f6ffnet werden."
        );
      }

      const { url } = await res.json();
      window.location.href = url;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Ein Fehler ist aufgetreten."
      );
      setLoading(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Current Plan & Usage */}
      <Card>
        <CardHeader>
          <CardTitle>Aktueller Plan</CardTitle>
          <CardDescription>
            Sie nutzen derzeit den <strong>{currentPlanName}</strong>-Plan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>Nachrichten diesen Monat</span>
              <span className="font-medium">
                {messageCount.toLocaleString("de-DE")} /{" "}
                {messageLimit.toLocaleString("de-DE")}
              </span>
            </div>
            <Progress value={usagePercent} />
          </div>
        </CardContent>
        {hasStripeCustomer && (
          <CardFooter>
            <Button
              variant="outline"
              onClick={handleManageSubscription}
              disabled={loading === "portal"}
            >
              {loading === "portal"
                ? "Wird ge\u00f6ffnet..."
                : "Abo verwalten"}
            </Button>
          </CardFooter>
        )}
      </Card>

      {/* Plan Cards */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Verf\u00fcgbare Pl\u00e4ne</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.key}
              className={
                plan.isCurrent
                  ? "border-primary ring-1 ring-primary"
                  : ""
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {plan.isCurrent && (
                    <Badge variant="default">Aktuell</Badge>
                  )}
                </div>
                <CardDescription>
                  <span className="text-2xl font-bold text-foreground">
                    {plan.priceEurCents === 0
                      ? "Kostenlos"
                      : `${(plan.priceEurCents / 100).toLocaleString("de-DE")} \u20AC`}
                  </span>
                  {plan.priceEurCents > 0 && (
                    <span className="text-sm"> / Monat</span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.isCurrent ? (
                  <Button className="w-full" variant="outline" disabled>
                    Aktueller Plan
                  </Button>
                ) : plan.key === "free" ? (
                  hasStripeCustomer ? (
                    <Button
                      className="w-full"
                      variant="outline"
                      onClick={handleManageSubscription}
                      disabled={loading === "portal"}
                    >
                      Downgraden
                    </Button>
                  ) : (
                    <Button className="w-full" variant="outline" disabled>
                      Aktueller Plan
                    </Button>
                  )
                ) : plan.key === "business" && currentPlan !== "business" ? (
                  <Button
                    className="w-full"
                    onClick={() => handleUpgrade("business")}
                    disabled={loading === "business"}
                  >
                    {loading === "business"
                      ? "Wird geladen..."
                      : "Kontakt aufnehmen"}
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => handleUpgrade(plan.key)}
                    disabled={loading === plan.key}
                  >
                    {loading === plan.key
                      ? "Wird geladen..."
                      : "Upgraden"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
