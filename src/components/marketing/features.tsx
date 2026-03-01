/**
 * Features section showcasing 4 key selling points.
 *
 * Uses Lucide icons and translated text from the features namespace.
 *
 * @module
 */

"use client";

import { useTranslations } from "next-intl";
import { Shield, Code, Brain, BarChart3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const featureKeys = [
  { key: "gdpr" as const, Icon: Shield },
  { key: "integration" as const, Icon: Code },
  { key: "ai" as const, Icon: Brain },
  { key: "analytics" as const, Icon: BarChart3 },
];

export function FeaturesSection() {
  const t = useTranslations("features");

  return (
    <section id="features" className="border-t bg-muted/30 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featureKeys.map(({ key, Icon }) => (
            <Card key={key} className="border-0 bg-background shadow-none">
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-lg">
                  {t(`${key}.title`)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {t(`${key}.description`)}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
