import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

/**
 * To add a new language (e.g., 'es', 'ja', 'de'):
 * 1. Add the locale code to `locales` below.
 * 2. Create `messages/<locale>.json` mirroring `messages/en.json`.
 * 3. Update the matcher regex in `src/middleware.ts`.
 */
export const routing = defineRouting({
  locales: ['en', 'th'],
  defaultLocale: 'en',
  localePrefix: 'always',
});

export type AppLocale = (typeof routing.locales)[number];

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
