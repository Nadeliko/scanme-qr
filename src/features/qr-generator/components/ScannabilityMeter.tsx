'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { ContrastReport } from '../types';

interface ScannabilityMeterProps {
  report: ContrastReport;
}

export function ScannabilityMeter({ report }: ScannabilityMeterProps) {
  const t = useTranslations('studio.preview.contrast');

  const config =
    report.level === 'excellent'
      ? {
          icon: CheckCircle2,
          badgeBg: 'border-emerald-200 bg-emerald-50 text-emerald-800',
          barColor: 'bg-emerald-500',
          barWidth: 'w-full',
          title: t('excellent'),
          desc: t('excellentDesc'),
        }
      : report.level === 'caution'
        ? {
            icon: AlertTriangle,
            badgeBg: 'border-amber-200 bg-amber-50 text-amber-800',
            barColor: 'bg-amber-500',
            barWidth: 'w-2/3',
            title: report.isInverted ? t('inverted') : t('caution'),
            desc: report.isInverted ? t('invertedDesc') : t('cautionDesc'),
          }
        : {
            icon: XCircle,
            badgeBg: 'border-red-200 bg-red-50 text-red-800',
            barColor: 'bg-red-500',
            barWidth: 'w-1/4',
            title: t('poor'),
            desc: t('poorDesc'),
          };

  const Icon = config.icon;

  return (
    <div className={`rounded-xl border p-3 ${config.badgeBg}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <Icon className="h-4 w-4 shrink-0" />
          <span>{config.title}</span>
        </div>
        <span className="shrink-0 rounded-md bg-white/70 px-1.5 py-0.5 font-mono text-[11px] font-bold">
          {t('ratio', { ratio: report.ratio.toFixed(1) })}
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
        <div
          className={`h-full rounded-full transition-all duration-300 ${config.barColor} ${config.barWidth}`}
        />
      </div>

      <p className="mt-1.5 text-[11px] leading-snug opacity-90">
        {config.desc}
      </p>
    </div>
  );
}
