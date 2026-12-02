import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { routing } from '@/i18n/routing';

const PUBLIC_PATHS = ['', '/scan', '/support', '/about', '/privacy', '/terms'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of PUBLIC_PATHS) {
    const languages: Record<string, string> = {};
    for (const locale of routing.locales) {
      languages[locale] = `${SITE_CONFIG.url}/${locale}${path}`;
    }

    for (const locale of routing.locales) {
      entries.push({
        url: `${SITE_CONFIG.url}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === '' || path === '/scan' ? 'weekly' : 'monthly',
        priority: path === '' ? 1.0 : path === '/scan' ? 0.9 : 0.5,
        alternates: { languages },
      });
    }
  }

  return entries;
}
