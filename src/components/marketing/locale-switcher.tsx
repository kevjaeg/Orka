/**
 * Locale switcher component for toggling between DE and EN.
 *
 * @module
 */

"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  function switchLocale(newLocale: Locale) {
    router.replace(pathname, { locale: newLocale });
  }

  return (
    <div className="flex items-center gap-1 text-sm">
      <button
        onClick={() => switchLocale("de")}
        className={`rounded px-1.5 py-0.5 transition-colors ${
          locale === "de"
            ? "font-semibold text-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
        aria-label="Deutsch"
      >
        DE
      </button>
      <span className="text-muted-foreground">|</span>
      <button
        onClick={() => switchLocale("en")}
        className={`rounded px-1.5 py-0.5 transition-colors ${
          locale === "en"
            ? "font-semibold text-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
        aria-label="English"
      >
        EN
      </button>
    </div>
  );
}
