'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { SITE_CONFIG } from '@/config/site';

interface AdSlotProps {
  zone: 'zone-a-banner' | 'zone-b-modal' | 'zone-c-scanner' | 'zone-d-play';
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

/**
 * Policy-compliant Google AdSense slot component.
 * Automatically renders a live <ins className="adsbygoogle" /> unit when
 * NEXT_PUBLIC_ADSENSE_CLIENT_ID + matching slot ID are configured in env vars.
 */
export function AdSlot({ zone, className = '' }: AdSlotProps) {
  const t = useTranslations('monetization');
  const pushedRef = useRef(false);

  const clientId = SITE_CONFIG.adsense.clientId;
  const slotId =
    zone === 'zone-a-banner'
      ? SITE_CONFIG.adsense.slots.banner
      : zone === 'zone-c-scanner'
        ? SITE_CONFIG.adsense.slots.scanner
        : zone === 'zone-d-play'
          ? SITE_CONFIG.adsense.slots.play
          : '';

  const isLiveAd = Boolean(clientId && slotId);

  useEffect(() => {
    if (!isLiveAd || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore if AdSense script is blocked by an ad blocker
    }
  }, [isLiveAd]);

  if (isLiveAd) {
    if (zone === 'zone-d-play') {
      return (
        <aside
          aria-label={t('adLabel')}
          data-ad-zone={zone}
          className={`mx-auto flex h-[54px] w-full max-w-lg items-center justify-center overflow-hidden rounded-xl border border-orange-100 bg-white px-2 text-center ${className}`}
        >
          <ins
            className="adsbygoogle"
            style={{ display: 'inline-block', width: '320px', height: '50px' }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
          />
        </aside>
      );
    }

    return (
      <aside
        aria-label={t('adLabel')}
        data-ad-zone={zone}
        className={`overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-3 text-center ${className}`}
      >
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          {t('adLabel')}
        </p>
        <ins
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  if (zone === 'zone-d-play') {
    return (
      <aside
        aria-label={t('adLabel')}
        data-ad-zone={zone}
        className={`mx-auto flex h-[54px] w-full max-w-lg items-center justify-center gap-2 rounded-xl border border-dashed border-orange-200/90 bg-orange-50/40 px-3 text-center ${className}`}
      >
        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-700">
          {t('adLabel')}
        </span>
        <span className="text-xs font-medium text-zinc-400">
          Google AdSense · 320×50
        </span>
      </aside>
    );
  }

  if (zone === 'zone-a-banner') {
    return (
      <aside
        aria-label={t('adLabel')}
        data-ad-zone={zone}
        className={`rounded-2xl border border-dashed border-zinc-300 bg-zinc-100/70 px-6 py-5 text-center ${className}`}
      >
        <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-1">
          <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            {t('adLabel')}
          </span>
          <p className="text-xs font-semibold text-zinc-600">
            {t('bannerTitle')}
          </p>
          <p className="text-[11px] text-zinc-400">{t('bannerSubtitle')}</p>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={t('adLabel')}
      data-ad-zone={zone}
      className={`rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center ${className}`}
    >
      <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {t('adLabel')}
      </span>
      <p className="mt-1.5 text-xs font-semibold text-zinc-600">
        {t('modal.adSlotTitle')}
      </p>
      <p className="mt-0.5 text-[11px] text-zinc-400">
        {t('modal.adSlotDesc')}
      </p>
    </aside>
  );
}
