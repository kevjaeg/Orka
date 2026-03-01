/**
 * Shared wrapper for legal pages (Datenschutz, Impressum, AGB).
 *
 * Shows a "courtesy translation" banner on English pages and
 * a "last updated" date.
 *
 * @module
 */

"use client";

import { useTranslations, useLocale } from "next-intl";

interface LegalPageProps {
  children: React.ReactNode;
  lastUpdated: string;
}

export function LegalPage({ children, lastUpdated }: LegalPageProps) {
  const t = useTranslations("legal");
  const locale = useLocale();

  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      {locale === "en" && (
        <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {t("courtesyTranslation")}
        </div>
      )}

      <div className="mb-8 text-sm text-muted-foreground">
        {t("lastUpdated", { date: lastUpdated })}
      </div>

      <div className="prose prose-neutral max-w-none dark:prose-invert">
        {children}
      </div>
    </article>
  );
}
