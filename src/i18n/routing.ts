/**
 * next-intl routing configuration.
 *
 * Defines available locales and prefix strategy.
 * Default locale (de) has no prefix, English uses /en prefix.
 *
 * @module
 */

import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["de", "en"],
  defaultLocale: "de",
  localePrefix: "as-needed",
  localeDetection: true,
});

export type Locale = (typeof routing.locales)[number];
