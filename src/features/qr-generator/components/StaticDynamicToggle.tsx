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
      className="grid grid-cols-2 gap-1.5 rounded-xl border border-orange-100 bg-orange-50/50 p-1 lg:gap-2 lg:rounded-2xl lg:p-1.5"
      role="group"
      aria-label="QR Mode"
    >
      <button
        type="button"
        aria-pressed={isStatic}
        onClick={onSelectStatic}
        className={`flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition lg:rounded-xl lg:px-4 lg:py-2.5 ${
          isStatic
            ? 'bg-white shadow-sm ring-1 ring-orange-200'
            : 'hover:bg-white/70'
        }`}
      >
        <span
          className={`flex items-center gap-1.5 text-xs font-bold lg:gap-2 lg:text-sm ${
            isStatic ? 'text-zinc-900' : 'text-zinc-700'
          }`}
        >
          <QrCode className="h-3.5 w-3.5 text-orange-500 lg:h-4 lg:w-4" />
          {t('staticTitle')}
        </span>
        <span className="mt-0.5 hidden text-xs font-semibold text-orange-600 sm:block">
          {t('staticBadge')}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={isDynamic}
        onClick={onSelectDynamic}
        className={`flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition lg:rounded-xl lg:px-4 lg:py-2.5 ${
          isDynamic
            ? 'bg-white shadow-sm ring-1 ring-amber-400/50'
            : isPremium
              ? 'hover:bg-white/70'
              : 'cursor-pointer opacity-85 hover:bg-white/60'
        }`}
      >
        <span className="flex w-full items-center justify-between gap-1 text-xs font-bold text-zinc-800 lg:text-sm">
          <span className="flex items-center gap-1.5 lg:gap-2">
            {isPremium ? (
              <Sparkles className="h-3.5 w-3.5 text-amber-500 lg:h-4 lg:w-4" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-600 lg:h-4 lg:w-4" />
            )}
            {t('dynamicTitle')}
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 lg:px-2 lg:text-[11px]">
            <Crown className="h-2.5 w-2.5 lg:h-3 lg:w-3" />
            {t('premiumBadge')}
          </span>
        </span>
        <span className="mt-0.5 hidden text-xs font-medium text-zinc-500 sm:block">
          {t('dynamicBadge')}
        </span>
      </button>
    </div>
  );
}
