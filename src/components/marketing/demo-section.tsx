/**
 * Live demo section with embedded Orka chatbot.
 *
 * Shows a placeholder demo area. In production, this would embed
 * a real ChatWidget with a demo bot slug.
 *
 * @module
 */

"use client";

import { useTranslations } from "next-intl";

export function DemoSection() {
  const t = useTranslations("demo");
  const appUrl = typeof window !== "undefined"
    ? window.location.origin
    : "";

  return (
    <section id="demo" className="border-t py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-2xl">
          <div className="overflow-hidden rounded-xl border shadow-lg">
            {/* Demo bot iframe -- uses the hosted chat page */}
            <div className="relative h-[500px] w-full bg-muted">
              {appUrl ? (
                <iframe
                  src={`${appUrl}/chat/demo-bot?embed=true`}
                  className="h-full w-full border-0"
                  title="Orka Demo Bot"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <p>Demo-Bot wird geladen...</p>
                </div>
              )}
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Powered by Orka
          </p>
        </div>
      </div>
    </section>
  );
}
