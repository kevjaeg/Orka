/**
 * AGB (Terms of Service) page.
 *
 * German version is legally binding, English is a courtesy translation.
 *
 * IMPORTANT: This is a placeholder with correct legal structure.
 * Must be reviewed by a qualified attorney before production use.
 *
 * @module
 */

import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { LegalPage } from "@/components/marketing/legal-page";
import { TermsContentDe } from "@/components/marketing/terms-de";
import { TermsContentEn } from "@/components/marketing/terms-en";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "terms" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function AgbPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  return (
    <LegalPage lastUpdated="28.02.2026">
      {locale === "de" ? <TermsContentDe /> : <TermsContentEn />}
    </LegalPage>
  );
}
