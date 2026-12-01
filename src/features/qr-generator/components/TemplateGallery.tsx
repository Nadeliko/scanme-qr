'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Ban, Check, LayoutTemplate } from 'lucide-react';
import { PRESET_LOGO_DATA_URLS } from '../logos';
import {
  buildStyleFromTemplate,
  QR_TEMPLATES,
  type QrTemplateDefinition,
  type TemplateCategoryId,
} from '../templates';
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

const CATEGORIES: TemplateCategoryId[] = [
  'all',
  'wifi',
  'food',
  'payment',
  'social',
  'business',
  'promo',
];

export function TemplateGallery({
  activeTemplateId,
  onApplyTemplate,
  onClearTemplate,
}: TemplateGalleryProps) {
  const t = useTranslations('studio.customize.templates');
  const locale = useLocale();
  const isThai = locale === 'th';
  const [category, setCategory] = useState<TemplateCategoryId>('all');

  const filtered =
    category === 'all'
      ? QR_TEMPLATES
      : QR_TEMPLATES.filter((item) => item.category === category);

  const handleSelect = (tpl: QrTemplateDefinition) => {
    // Clicking the currently selected template again exits / clears the template
    if (activeTemplateId === tpl.id) {
      onClearTemplate();
      return;
    }
    const nextStyle = buildStyleFromTemplate(tpl, locale);
    onApplyTemplate(nextStyle, tpl.id, tpl.suggestedType);
  };

  return (
    <div className="space-y-3.5">
      {/* Category filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          const count =
            cat === 'all'
              ? QR_TEMPLATES.length
              : QR_TEMPLATES.filter((x) => x.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-200 hover:text-orange-700'
              }`}
            >
              <span>{t(`categories.${cat}`)}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable template grid */}
      <div className="grid max-h-[340px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
        {/* "No Template" option shown on EVERY category tab & selected by default */}
        <button
          type="button"
          onClick={onClearTemplate}
          className={`group relative flex flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition ${
            activeTemplateId === null
              ? 'border-orange-500 bg-orange-50/50 ring-2 ring-orange-500/20'
              : 'border-zinc-200 bg-white hover:border-orange-300 hover:bg-orange-50/30'
          }`}
        >
          {activeTemplateId === null && (
            <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
              <Check className="h-2.5 w-2.5" />
            </span>
          )}
          <div className="flex h-[76px] w-20 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 text-zinc-400">
            <Ban className="h-5 w-5" />
          </div>
          <span className="mt-2 line-clamp-1 text-[11px] font-bold text-zinc-800">
            {t('noTemplate')}
          </span>
        </button>

        {filtered.map((tpl) => {
          const selected = activeTemplateId === tpl.id;
          const frameColor = tpl.style.frameColor ?? '#09090b';
          const accentColor = tpl.style.frameAccentColor ?? '#ffffff';
          const textColor = tpl.style.frameTextColor ?? '#ffffff';
          const dotColor =
            tpl.style.colorMode === 'gradient'
              ? tpl.style.gradientStart ?? '#09090b'
              : tpl.style.foregroundColor ?? '#09090b';
          const fs = tpl.style.frameStyle ?? 'card';
          const isSolidFrame = fs === 'top' || fs === 'bottom' || fs === 'phone';
          const cardBg = isSolidFrame ? frameColor : accentColor;
          const captionColor = isSolidFrame ? textColor : frameColor;
          const logoUrl = tpl.logo ? PRESET_LOGO_DATA_URLS[tpl.logo] : null;

          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleSelect(tpl)}
              className={`group relative flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                selected
                  ? 'border-orange-500 bg-orange-50/50 ring-2 ring-orange-500/20'
                  : 'border-zinc-200 bg-white hover:border-orange-300 hover:bg-orange-50/30'
              }`}
            >
              {selected && (
                <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
                  <Check className="h-2.5 w-2.5" />
                </span>
              )}

              {/* Mini visual card swatch */}
              <div
                className="flex w-20 flex-col items-center rounded-xl p-1.5 shadow-sm"
                style={{
                  backgroundColor: cardBg,
                  border: isSolidFrame ? 'none' : `2px solid ${frameColor}`,
                }}
              >
                {fs === 'badge-top' && (
                  <span
                    className="mb-1 rounded-full px-2 py-0.5 text-[7px] font-extrabold leading-none"
                    style={{ backgroundColor: frameColor, color: textColor }}
                  >
                    {(isThai ? tpl.frameTextTh : tpl.frameTextEn).slice(0, 10)}
                  </span>
                )}
                {fs === 'phone' && (
                  <span
                    className="mb-1 h-0.5 w-5 rounded-full opacity-40"
                    style={{ backgroundColor: textColor }}
                  />
                )}

                {/* Mini QR matrix + center logo */}
                <div className="relative flex h-12 w-12 items-center justify-center rounded-md bg-white p-1">
                  <svg
                    viewBox="0 0 21 21"
                    className="h-full w-full"
                    aria-hidden="true"
                  >
                    <rect x="1" y="1" width="6" height="6" rx="1" fill="none" stroke={dotColor} strokeWidth="1.5" />
                    <rect x="3" y="3" width="2" height="2" fill={dotColor} />
                    <rect x="14" y="1" width="6" height="6" rx="1" fill="none" stroke={dotColor} strokeWidth="1.5" />
                    <rect x="16" y="3" width="2" height="2" fill={dotColor} />
                    <rect x="1" y="14" width="6" height="6" rx="1" fill="none" stroke={dotColor} strokeWidth="1.5" />
                    <rect x="3" y="16" width="2" height="2" fill={dotColor} />
                    <rect x="9" y="2" width="2" height="2" fill={dotColor} />
                    <rect x="9" y="15" width="2" height="2" fill={dotColor} />
                    <rect x="15" y="15" width="4" height="4" rx="0.8" fill={dotColor} />
                    <rect x="2" y="9" width="2" height="2" fill={dotColor} />
                    <rect x="16" y="9" width="2" height="2" fill={dotColor} />
                  </svg>
                  {logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoUrl}
                      alt=""
                      className="absolute h-4 w-4 rounded bg-white p-0.5 shadow-sm"
                    />
                  )}
                </div>

                {fs !== 'badge-top' && (
                  <span
                    className="mt-1 max-w-full truncate text-[7px] font-extrabold leading-tight"
                    style={{ color: captionColor }}
                  >
                    {isThai ? tpl.frameTextTh : tpl.frameTextEn}
                  </span>
                )}
              </div>

              <span className="mt-2 line-clamp-1 text-[11px] font-bold text-zinc-800">
                {isThai ? tpl.nameTh : tpl.nameEn}
              </span>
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
