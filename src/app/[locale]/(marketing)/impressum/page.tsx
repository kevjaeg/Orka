/**
 * Impressum (Legal Notice) page.
 *
 * Required by German law (§5 TMG).
 * German version is legally binding, English is a courtesy translation.
 *
 * IMPORTANT: Replace all placeholder values with real company information.
 *
 * @module
 */

import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { LegalPage } from "@/components/marketing/legal-page";
import { ImprintContentDe } from "@/components/marketing/imprint-de";
import { ImprintContentEn } from "@/components/marketing/imprint-en";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "imprint" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function ImpressumPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  return (
    <LegalPage lastUpdated="28.02.2026">
      {locale === "de" ? <ImprintContentDe /> : <ImprintContentEn />}
    </LegalPage>
  );
}
