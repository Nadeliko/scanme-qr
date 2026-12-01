'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, AlertCircle, Landmark } from 'lucide-react';
import type { PromptPayPayloadInput } from '@/features/qr-generator/types';
import { buildPromptPayPayload } from './promptpay';

interface PromptPayFormProps {
  value: PromptPayPayloadInput;
  onChange: (next: PromptPayPayloadInput) => void;
}

export function PromptPayForm({ value, onChange }: PromptPayFormProps) {
  const t = useTranslations('studio.forms.promptpay');
  const trimmedTarget = value.target.trim();
  const validation = trimmedTarget
    ? buildPromptPayPayload(value.target, value.amount)
    : null;

  const detectedLabel =
    validation?.kind === 'phone'
      ? t('detectedPhone')
      : validation?.kind === 'nationalId'
        ? t('detectedNationalId')
        : validation?.kind === 'ewallet'
          ? t('detectedEwallet')
          : null;

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
        <Landmark className="h-3.5 w-3.5" />
        {t('badge')}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="promptpay-target"
            className="block text-sm font-semibold text-zinc-800"
          >
            {t('target')}
            <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
          </label>
          {detectedLabel && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {detectedLabel}
            </span>
          )}
        </div>
        <input
          id="promptpay-target"
          type="text"
          inputMode="numeric"
          value={value.target}
          onChange={(e) => onChange({ ...value, target: e.target.value })}
          placeholder={t('targetPlaceholder')}
          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
        />
        {trimmedTarget && validation && !validation.isValid ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {t('invalidTarget')}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-zinc-500">{t('hint')}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="promptpay-amount"
          className="block text-sm font-semibold text-zinc-800"
        >
          {t('amount')}
        </label>
        <div className="relative mt-1.5">
          <input
            id="promptpay-amount"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={value.amount}
            onChange={(e) => onChange({ ...value, amount: e.target.value })}
            placeholder={t('amountPlaceholder')}
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-3.5 pr-14 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-400">
            THB
          </span>
        </div>
      </div>
    </div>
  );
}
