'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Ban, Check, Crown, LayoutTemplate } from 'lucide-react';
import { UnifiedTemplateThumbnail } from '@/features/design-workspace/components/UnifiedTemplateThumbnail';
import type { ModularTemplateCategory } from '@/features/design-workspace/types';
import {
  buildStyleFromUnifiedTemplate,
  UNIFIED_TEMPLATE_CATALOG,
  type UnifiedTemplateItem,
} from '@/features/design-workspace/unifiedTemplates';
import type { QrContentType, QrStyleConfig } from '../types';

interface TemplateGalleryProps {
  activeTemplateId: string | null;
  onApplyTemplate: (
    style: QrStyleConfig,
    templateId: string,
    suggestedType: QrContentType
  ) => void;
  onClearTemplate: () => void;
}

const CATEGORIES: ModularTemplateCategory[] = [
  'all',
  'thai',
  'cafe',
  'payment',
  'social',
  'business',
];

export function TemplateGallery({
  activeTemplateId,
  onApplyTemplate,
  onClearTemplate,
}: TemplateGalleryProps) {
  const t = useTranslations('studio.customize.templates');
  const tWs = useTranslations('workspace.templates');
  const locale = useLocale();
  const isThai = locale === 'th';
  const [category, setCategory] = useState<ModularTemplateCategory>('all');

  const filtered =
    category === 'all'
      ? UNIFIED_TEMPLATE_CATALOG
      : category === 'thai'
        ? UNIFIED_TEMPLATE_CATALOG.filter((item) => item.collection === 'thai')
        : UNIFIED_TEMPLATE_CATALOG.filter((item) => item.category === category);

  const handleSelect = (item: UnifiedTemplateItem) => {
    if (activeTemplateId === item.id) {
      onClearTemplate();
      return;
    }
    const { style, suggestedType } = buildStyleFromUnifiedTemplate(
      item,
      locale
    );
    onApplyTemplate(style, item.id, suggestedType);
  };

  return (
    <div className="space-y-3.5">
      {/* Single Unified Category Filter Pills (same categories as Canvas!) */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          const isThaiSpecial = cat === 'thai';
          const count =
            cat === 'all'
              ? UNIFIED_TEMPLATE_CATALOG.length
              : cat === 'thai'
                ? UNIFIED_TEMPLATE_CATALOG.filter((x) => x.collection === 'thai')
                    .length
                : UNIFIED_TEMPLATE_CATALOG.filter((x) => x.category === cat)
                    .length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                isThaiSpecial
                  ? active
                    ? 'border-amber-500 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                    : 'border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-800 hover:border-amber-400 hover:from-amber-100 hover:to-orange-100'
                  : active
                    ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-200 hover:text-orange-700'
              }`}
            >
              {isThaiSpecial && (
                <Crown
                  className={`h-3 w-3 ${active ? 'text-amber-100' : 'text-amber-600'}`}
                />
              )}
              <span>{tWs(`categories.${cat}`)}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] ${
                  active
                    ? 'bg-white/25 text-white'
                    : isThaiSpecial
                      ? 'bg-amber-200/70 text-amber-900'
                      : 'bg-zinc-100 text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clear / No Template Pill */}
      <button
        type="button"
        onClick={onClearTemplate}
        className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-left transition ${
          activeTemplateId === null
            ? 'border-orange-500 bg-orange-50/70 text-orange-700 ring-2 ring-orange-500/20'
            : 'border-dashed border-zinc-300 bg-white text-zinc-600 hover:border-orange-300 hover:bg-orange-50/30'
        }`}
      >
        <span className="inline-flex items-center gap-2 text-xs font-bold">
          <Ban className="h-4 w-4" />
          {t('noTemplate')}
        </span>
        {activeTemplateId === null && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
            <Check className="h-2.5 w-2.5" />
          </span>
        )}
      </button>

      {/* Large, Clean Real-Preview Unified Template Grid (identical to Canvas!) */}
      <div className="grid max-h-[460px] grid-cols-2 gap-3 overflow-y-auto pr-1">
        {filtered.map((item) => {
          const selected = activeTemplateId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item)}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition ${
                selected
                  ? 'border-orange-500 shadow-sm ring-2 ring-orange-500/25'
                  : 'border-zinc-200/90 hover:border-orange-300 hover:shadow-sm'
              }`}
            >
              {selected && (
                <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-white shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <UnifiedTemplateThumbnail
                item={item}
                isThai={isThai}
                className="h-44 sm:h-48"
              />
              <div className="border-t border-zinc-100 bg-white px-2.5 py-2">
                <span className="block truncate text-[12px] font-bold text-zinc-900">
                  {isThai ? item.nameTh : item.nameEn}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        <LayoutTemplate className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <span>{t('hint')}</span>
      </p>
    </div>
  );
}
