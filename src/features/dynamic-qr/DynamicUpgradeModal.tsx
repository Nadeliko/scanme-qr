'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Check, CheckCircle2, Sparkles, X } from 'lucide-react';
import type { LocalizedPremiumPrice } from './pricing';

interface DynamicUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRICING_CACHE_KEY = 'scanme_geo_pricing_v1';

const DEFAULT_USD_PRICE: LocalizedPremiumPrice = {
  countryCode: null,
  currency: 'USD',
  amount: 12,
  formatted: '$12',
  isFixedThb: false,
  baseUsd: 12,
};

export function DynamicUpgradeModal({
  isOpen,
  onClose,
}: DynamicUpgradeModalProps) {
  const t = useTranslations('dynamicModal');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [pricing, setPricing] = useState<LocalizedPremiumPrice>(DEFAULT_USD_PRICE);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    try {
      const cached = window.sessionStorage.getItem(PRICING_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as LocalizedPremiumPrice;
        if (parsed && typeof parsed.formatted === 'string') {
          setPricing(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { pricing?: LocalizedPremiumPrice } | null) => {
        if (cancelled || !data?.pricing) return;
        setPricing(data.pricing);
        try {
          window.sessionStorage.setItem(
            PRICING_CACHE_KEY,
            JSON.stringify(data.pricing)
          );
        } catch {
          // ignore storage errors
        }
      })
      .catch(() => {
        // Keep default USD $12/year
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  const features = [
    t('features.edit'),
    t('features.analytics'),
    t('features.fast'),
    t('features.honest'),
  ];

  const showUsdReference =
    !pricing.isFixedThb && pricing.currency !== 'USD';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dynamic-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          {t('badge')}
        </div>

        <h2
          id="dynamic-modal-title"
          className="mt-3 text-xl font-bold tracking-tight text-zinc-900"
        >
          {t('title')}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
          {t('subtitle')}
        </p>

        <div className="mt-4 flex flex-wrap items-baseline gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
          <span className="text-2xl font-extrabold tracking-tight text-zinc-900">
            {pricing.formatted}
          </span>
          <span className="text-sm font-semibold text-zinc-600">
            {t('perYear')}
          </span>
          {showUsdReference && (
            <span className="ml-auto text-xs font-medium text-zinc-400">
              (~${pricing.baseUsd} USD)
            </span>
          )}
        </div>

        <ul className="mt-4 space-y-2.5">
          {features.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 text-sm text-zinc-700"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-3 w-3" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {submitted ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
            <p className="mt-1.5 text-sm font-semibold text-emerald-900">
              {t('joinedTitle')}
            </p>
            <p className="mt-0.5 text-xs text-emerald-700">{t('joinedDesc')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              {t('joinButton')}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-xl py-2 text-center text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          {t('close')}
        </button>
      </div>
    </div>
  );
}
