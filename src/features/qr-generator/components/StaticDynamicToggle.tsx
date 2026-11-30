'use client';

import { useTranslations } from 'next-intl';
import { Crown, Lock, QrCode, Sparkles } from 'lucide-react';

interface StaticDynamicToggleProps {
  mode: 'static' | 'dynamic';
  isPremium: boolean;
  onSelectStatic: () => void;
  onSelectDynamic: () => void;
}

export function StaticDynamicToggle({
  mode,
  isPremium,
  onSelectStatic,
  onSelectDynamic,
}: StaticDynamicToggleProps) {
  const t = useTranslations('studio.preview.modeToggle');

  const isStatic = mode === 'static';
  const isDynamic = mode === 'dynamic' && isPremium;

  return (
    <div
      className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
      role="group"
      aria-label="QR Mode"
    >
      <button
        type="button"
        aria-pressed={isStatic}
        onClick={onSelectStatic}
        className={`flex flex-col items-start rounded-lg px-3 py-2 text-left transition ${
          isStatic
            ? 'bg-white shadow-sm ring-1 ring-zinc-900/5'
            : 'hover:bg-white/70'
        }`}
      >
        <span
          className={`flex items-center gap-1.5 text-xs font-bold ${
            isStatic ? 'text-zinc-900' : 'text-zinc-700'
          }`}
        >
          <QrCode className="h-3.5 w-3.5 text-emerald-600" />
          {t('staticTitle')}
        </span>
        <span className="mt-0.5 text-[11px] font-semibold text-emerald-700">
          {t('staticBadge')}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={isDynamic}
        onClick={onSelectDynamic}
        className={`flex flex-col items-start rounded-lg px-3 py-2 text-left transition ${
          isDynamic
            ? 'bg-white shadow-sm ring-1 ring-amber-400/50'
            : isPremium
              ? 'hover:bg-white/70'
              : 'cursor-pointer opacity-85 hover:bg-white/60'
        }`}
      >
        <span className="flex w-full items-center justify-between gap-1 text-xs font-bold text-zinc-800">
          <span className="flex items-center gap-1.5">
            {isPremium ? (
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-600" />
            )}
            {t('dynamicTitle')}
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
            <Crown className="h-2.5 w-2.5" />
            {t('premiumBadge')}
          </span>
        </span>
        <span className="mt-0.5 text-[11px] font-medium text-zinc-500">
          {t('dynamicBadge')}
        </span>
      </button>
    </div>
  );
}
