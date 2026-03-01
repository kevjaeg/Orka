/**
 * next-intl server request configuration.
 *
 * Loaded by the next-intl plugin to provide messages and locale
 * to server components and the middleware.
 *
 * @module
 */

import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import type { Locale } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  // Validate the incoming locale
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale as Locale)) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
