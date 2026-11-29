'use client';

import { useTranslations } from 'next-intl';

interface AdSlotProps {
  zone: 'zone-a-banner' | 'zone-b-modal' | 'zone-c-scanner';
  className?: string;
}

/**
 * Reusable AdSense placeholder component.
 * Replace the inner placeholder markup with `<ins className="adsbygoogle" ... />`
 * once your AdSense publisher ID and slot IDs are approved.
 */
export function AdSlot({ zone, className = '' }: AdSlotProps) {
  const t = useTranslations('monetization');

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
