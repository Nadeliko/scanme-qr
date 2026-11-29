'use client';

import { useTranslations } from 'next-intl';
import { Lock, Sparkles } from 'lucide-react';

interface StaticDynamicToggleProps {
  onClickDynamic: () => void;
}

export function StaticDynamicToggle({
  onClickDynamic,
}: StaticDynamicToggleProps) {
  const t = useTranslations('studio.preview.modeToggle');

  return (
    <div
      className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
      role="group"
      aria-label="QR Mode"
    >
      <button
        type="button"
        aria-pressed="true"
        className="flex flex-col items-start rounded-lg bg-white px-3 py-2 text-left shadow-sm ring-1 ring-zinc-900/5"
      >
        <span className="flex items-center gap-1 text-xs font-bold text-zinc-900">
          <Lock className="h-3 w-3 text-emerald-600" />
          {t('staticTitle')}
        </span>
        <span className="mt-0.5 text-[11px] font-semibold text-emerald-700">
          {t('staticBadge')}
        </span>
      </button>

      <button
        type="button"
        aria-pressed="false"
        onClick={onClickDynamic}
        className="flex flex-col items-start rounded-lg px-3 py-2 text-left transition hover:bg-white/70"
      >
        <span className="flex items-center gap-1 text-xs font-bold text-zinc-700">
          <Sparkles className="h-3 w-3 text-amber-500" />
          {t('dynamicTitle')}
        </span>
        <span className="mt-0.5 text-[11px] font-medium text-zinc-500">
          {t('dynamicBadge')}
        </span>
      </button>
    </div>
  );
}
