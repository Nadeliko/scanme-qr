'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, BarChart3, RefreshCw, Zap } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { DynamicUpgradeModal } from './DynamicUpgradeModal';
import type { LocalizedPremiumPrice } from './pricing';

export function DynamicQrTeaser() {
  const t = useTranslations('dynamicPage');
  const tModal = useTranslations('dynamicModal');
  const [modalOpen, setModalOpen] = useState(false);
  const [priceLabel, setPriceLabel] = useState('$12');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { pricing?: LocalizedPremiumPrice } | null) => {
        if (!cancelled && data?.pricing?.formatted) {
          setPriceLabel(data.pricing.formatted);
        }
      })
      .catch(() => {
        // Keep default $12
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio sm:p-12">
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          {t('badge')}
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl">
          {t('title')}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600">
          {t('subtitle')}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <RefreshCw className="h-5 w-5 text-emerald-600" />
            <p className="mt-3 text-sm font-semibold text-zinc-900">
              {tModal('features.edit')}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <BarChart3 className="h-5 w-5 text-emerald-600" />
            <p className="mt-3 text-sm font-semibold text-zinc-900">
              {tModal('features.analytics')}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <Zap className="h-5 w-5 text-emerald-600" />
            <p className="mt-3 text-sm font-semibold text-zinc-900">
              {tModal('features.fast')}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            {tModal('joinButton')} ({priceLabel} {tModal('perYear')})
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('backToGenerator')}
          </Link>
        </div>
      </div>

      <DynamicUpgradeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </section>
  );
}
