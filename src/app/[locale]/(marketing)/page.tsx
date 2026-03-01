/**
 * Marketing landing page.
 *
 * Composes Hero, Features, Demo, and Pricing sections.
 * All text is sourced from i18n message files via useTranslations/getTranslations.
 *
 * @module
 */

import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { HeroSection } from "@/components/marketing/hero";
import { FeaturesSection } from "@/components/marketing/features";
import { DemoSection } from "@/components/marketing/demo-section";
import { PricingSection } from "@/components/marketing/pricing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://orka.app";

  return {
    title: t("title"),
    description: t("description"),
    openGraph: {
      title: t("title"),
      description: t("description"),
      type: "website",
      url: appUrl,
      images: [
        {
          url: `${appUrl}/og.png`,
          width: 1200,
          height: 630,
          alt: "Orka - KI-Chatbot-Builder",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: [`${appUrl}/og.png`],
    },
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  return (
    <>
      <HeroSection />
      <FeaturesSection />
      <DemoSection />
      <PricingSection />
    </>
  );
}
