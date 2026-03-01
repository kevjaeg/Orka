/**
 * Typed navigation utilities for i18n-aware routes.
 *
 * Use these instead of next/link and next/navigation
 * in marketing (localized) pages.
 *
 * @module
 */

import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
