'use client';

import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { useAuth } from '@/features/auth/AuthContext';
import { usePathname } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics/trackEvent';

export function PageViewTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  const { user, loading } = useAuth();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;
    // Skip tracking admin console views so they don't inflate public traffic metrics
    if (pathname.startsWith('/admin')) return;

    const key = `${locale}:${pathname}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;

    trackEvent({
      eventType: 'page_view',
      locale,
      path: pathname,
      isMember: Boolean(user),
    });
  }, [pathname, locale, user, loading]);

  return null;
}
