'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, Flame, Globe2, Link2, ShieldCheck } from 'lucide-react';
import { Link } from '@/i18n/routing';

export function QrChainTeaser() {
  const t = useTranslations('qrChainPage');

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          <Flame className="h-3.5 w-3.5" />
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
            <Link2 className="h-5 w-5 text-zinc-700" />
            <p className="mt-3 text-xs font-medium text-zinc-500">
              {t('stat1Label')}
            </p>
            <p className="mt-0.5 text-lg font-bold text-zinc-900">
              {t('stat1Value')}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <Globe2 className="h-5 w-5 text-zinc-700" />
            <p className="mt-3 text-xs font-medium text-zinc-500">
              {t('stat2Label')}
            </p>
            <p className="mt-0.5 text-lg font-bold text-zinc-900">
              {t('stat2Value')}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <p className="mt-3 text-xs font-medium text-zinc-500">
              {t('stat3Label')}
            </p>
            <p className="mt-0.5 text-lg font-bold text-zinc-900">
              {t('stat3Value')}
            </p>
          </div>
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('backToGenerator')}
          </Link>
        </div>
      </div>
    </section>
  );
}
