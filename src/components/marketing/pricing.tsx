/**
 * Pricing section with three plan cards.
 *
 * Free, Pro, and Business tiers with feature checklists and CTAs.
 * All text sourced from the pricing translation namespace.
 *
 * @module
 */

"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Check } from "lucide-react";

type PlanKey = "free" | "pro" | "business";

const planKeys: PlanKey[] = ["free", "pro", "business"];

export function PricingSection() {
  const t = useTranslations("pricing");

  return (
    <section id="pricing" className="border-t bg-muted/30 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-8 md:grid-cols-3">
          {planKeys.map((plan) => {
            const isPro = plan === "pro";
            const isBusiness = plan === "business";
            const isFree = plan === "free";

            // Get features array safely
            const features: string[] = [];
            for (let i = 0; i < 10; i++) {
              try {
                const feature = t(`${plan}.features.${i}`);
                if (feature && !feature.startsWith("pricing.")) {
                  features.push(feature);
                } else {
                  break;
                }
              } catch {
                break;
              }
            }

            return (
              <Card
                key={plan}
                className={
                  isPro
                    ? "relative border-primary ring-1 ring-primary"
                    : ""
                }
              >
                {isPro && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge>{t("pro.popular")}</Badge>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-xl">
                    {t(`${plan}.name`)}
                  </CardTitle>
                  <CardDescription>
                    {t(`${plan}.description`)}
                  </CardDescription>
                  <div className="mt-4">
                    {isFree ? (
                      <span className="text-3xl font-bold">
                        {t(`${plan}.price`)}
                      </span>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">
                          {t(`${plan}.price`)} &euro;
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {t("monthly")}
                        </span>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {isFree && (
                    <Button className="w-full" variant="outline" asChild>
                      <Link href="/sign-up">{t(`${plan}.cta`)}</Link>
                    </Button>
                  )}
                  {isPro && (
                    <Button className="w-full" asChild>
                      <Link href="/sign-up">{t(`${plan}.cta`)}</Link>
                    </Button>
                  )}
                  {isBusiness && (
                    <Button className="w-full" variant="outline" asChild>
                      <a href="mailto:kontakt@orka.app">
                        {t(`${plan}.cta`)}
                      </a>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
