'use client';

import { useState, type ChangeEvent } from 'react';
import { useTranslations } from 'next-intl';
import {
  ChevronDown,
  Palette,
  Shapes,
  Image as ImageIcon,
  Sparkles,
  Frame,
  LayoutTemplate,
  RotateCcw,
  Upload,
  Trash2,
  X,
} from 'lucide-react';
import {
  CORNER_DOT_OPTIONS,
  CORNER_SQUARE_OPTIONS,
  DOT_STYLE_OPTIONS,
  FRAME_STYLE_OPTIONS,
  FRAME_TEXT_PRESETS,
  LOGO_CATEGORY_GROUPS,
  PRESET_LOGO_DATA_URLS,
} from '../constants';
import type { LogoCategoryId } from '../logos';
import { QR_TEMPLATES } from '../templates';
import type {
  BuiltInLogoId,
  FrameStyle,
  ImageQrMode,
  PresetLogoId,
  QrContentType,
  QrStyleConfig,
} from '../types';
import { TemplateGallery } from './TemplateGallery';

interface CustomizationAccordionsProps {
  style: QrStyleConfig;
  onChange: (next: QrStyleConfig) => void;
  onReset: () => void;
  activeTemplateId?: string | null;
  onApplyTemplate?: (
    style: QrStyleConfig,
    templateId: string,
    suggestedType: QrContentType
  ) => void;
}

type SectionKey = 'templates' | 'imageQr' | 'colors' | 'shapes' | 'logo' | 'frame';
type PopupTabKey = 'frame' | 'logo' | 'colors' | 'shapes';

const LIGHT_CARD_FRAMES = new Set<FrameStyle>([
  'card',
  'polaroid',
  'ticket',
  'double',
]);

export function CustomizationAccordions({
  style,
  onChange,
  onReset,
  activeTemplateId = null,
  onApplyTemplate,
}: CustomizationAccordionsProps) {
  const t = useTranslations('studio.customize');
  const [openSection, setOpenSection] = useState<SectionKey | null>('colors');
  const [logoCat, setLogoCat] = useState<'all' | LogoCategoryId>('all');
  const [popupTab, setPopupTab] = useState<PopupTabKey | null>(null);

  const handleSelectFrameStyle = (nextFrame: FrameStyle) => {
    const prevWasLight = LIGHT_CARD_FRAMES.has(style.frameStyle);
    const nextIsLight = LIGHT_CARD_FRAMES.has(nextFrame);
    let nextTextColor = style.frameTextColor;

    if (nextIsLight && !prevWasLight && nextTextColor.toLowerCase() === '#ffffff') {
      nextTextColor = style.frameColor;
    } else if (
      !nextIsLight &&
      prevWasLight &&
      nextTextColor.toLowerCase() === style.frameColor.toLowerCase()
    ) {
      nextTextColor = '#ffffff';
    }

    onChange({
      ...style,
      frameStyle: nextFrame,
      frameTextColor: nextTextColor,
    });
  };

  const toggleSection = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...style,
          logoPreset: 'custom',
          logoDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImageQrUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...style,
          imageQrDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePresetLogo = (preset: PresetLogoId) => {
    if (preset === 'none') {
      onChange({ ...style, logoPreset: 'none', logoDataUrl: null });
      return;
    }
    if (preset === 'custom') return;
    onChange({
      ...style,
      logoPreset: preset,
      logoDataUrl: PRESET_LOGO_DATA_URLS[preset],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          {t('heading')}
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <RotateCcw className="h-3 w-3" />
          {t('reset')}
        </button>
      </div>

      {/* 1. Image / Logo as QR Code (Artistic Halftone / Mask) */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => toggleSection('imageQr')}
          aria-expanded={openSection === 'imageQr'}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>{t('imageQr.title')}</span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {t('imageQr.badge')}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${openSection === 'imageQr' ? 'rotate-180' : ''
              }`}
          />
        </button>

        {openSection === 'imageQr' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div className="flex flex-wrap items-center gap-3">
              {style.imageQrDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={style.imageQrDataUrl}
                  alt="Image QR source"
                  className="h-12 w-12 rounded-xl border border-zinc-200 bg-zinc-50 object-cover"
                />
              )}

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800">
                <Upload className="h-3.5 w-3.5" />
                {t('imageQr.upload')}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleImageQrUpload}
                  className="hidden"
                />
              </label>

              {style.imageQrDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...style, imageQrDataUrl: null })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('imageQr.remove')}
                </button>
              )}
            </div>

            {style.imageQrDataUrl && (
              <div className="space-y-4 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5">
                <div>
                  <span className="block text-xs font-semibold text-zinc-600">
                    {t('imageQr.mode')}
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(['halftone', 'mask'] as ImageQrMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onChange({ ...style, imageQrMode: m })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${style.imageQrMode === m
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                      >
                        {t(`imageQr.${m}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                    <span>{t('imageQr.strength')}</span>
                    <span className="font-mono text-zinc-800">
                      {Math.round(style.imageQrStrength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.55}
                    max={1}
                    step={0.01}
                    value={style.imageQrStrength}
                    onChange={(e) =>
                      onChange({
                        ...style,
                        imageQrStrength: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full accent-zinc-900"
                  />
                </div>
              </div>
            )}

            <p className="text-xs text-zinc-500">{t('imageQr.hint')}</p>
          </div>
        )}
      </div>

      {/* 1. Colors & Gradient */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => toggleSection('colors')}
          aria-expanded={openSection === 'colors'}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
            <Palette className="h-4 w-4 text-zinc-500" />
            {t('colors.title')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${openSection === 'colors' ? 'rotate-180' : ''
              }`}
          />
        </button>

        {openSection === 'colors' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-600">
                {t('colors.mode')}
              </span>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onChange({ ...style, colorMode: 'solid' })}
                  className={`rounded-md px-3 py-1 transition ${style.colorMode === 'solid'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500'
                    }`}
                >
                  {t('colors.solid')}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...style, colorMode: 'gradient' })}
                  className={`rounded-md px-3 py-1 transition ${style.colorMode === 'gradient'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500'
                    }`}
                >
                  {t('colors.gradient')}
                </button>
              </div>
            </div>

            {style.colorMode === 'solid' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <ColorPickerField
                  label={t('colors.foreground')}
                  value={style.foregroundColor}
                  onChange={(color) =>
                    onChange({ ...style, foregroundColor: color })
                  }
                />
                <ColorPickerField
                  label={t('colors.background')}
                  value={style.backgroundColor}
                  onChange={(color) =>
                    onChange({ ...style, backgroundColor: color })
                  }
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <ColorPickerField
                    label={t('colors.gradientStart')}
                    value={style.gradientStart}
                    onChange={(color) =>
                      onChange({ ...style, gradientStart: color })
                    }
                  />
                  <ColorPickerField
                    label={t('colors.gradientEnd')}
                    value={style.gradientEnd}
                    onChange={(color) =>
                      onChange({ ...style, gradientEnd: color })
                    }
                  />
                  <ColorPickerField
                    label={t('colors.background')}
                    value={style.backgroundColor}
                    onChange={(color) =>
                      onChange({ ...style, backgroundColor: color })
                    }
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                    <span>{t('colors.gradientAngle')}</span>
                    <span className="font-mono text-zinc-800">
                      {style.gradientAngle}Â°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={15}
                    value={style.gradientAngle}
                    onChange={(e) =>
                      onChange({
                        ...style,
                        gradientAngle: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full accent-zinc-900"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Shapes & Corner Eyes */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => toggleSection('shapes')}
          aria-expanded={openSection === 'shapes'}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
            <Shapes className="h-4 w-4 text-zinc-500" />
            {t('shapes.title')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${openSection === 'shapes' ? 'rotate-180' : ''
              }`}
          />
        </button>

        {openSection === 'shapes' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div>
              <p className="text-xs font-semibold text-zinc-600">
                {t('shapes.dots')}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DOT_STYLE_OPTIONS.map((dot) => (
                  <button
                    key={dot}
                    type="button"
                    onClick={() => onChange({ ...style, dotType: dot })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${style.dotType === dot
                      ? 'border-zinc-900 bg-zinc-900 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                      }`}
                  >
                    {t(`shapes.styles.${dot}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-zinc-600">
                  {t('shapes.cornerSquare')}
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {CORNER_SQUARE_OPTIONS.map((cs) => (
                    <button
                      key={cs}
                      type="button"
                      onClick={() =>
                        onChange({ ...style, cornerSquareType: cs })
                      }
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${style.cornerSquareType === cs
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                    >
                      {t(`shapes.styles.${cs}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-600">
                  {t('shapes.cornerDot')}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {CORNER_DOT_OPTIONS.map((cd) => (
                    <button
                      key={cd}
                      type="button"
                      onClick={() => onChange({ ...style, cornerDotType: cd })}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${style.cornerDotType === cd
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                    >
                      {t(`shapes.styles.${cd}`)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Center Logo */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => toggleSection('logo')}
          aria-expanded={openSection === 'logo'}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
            <ImageIcon className="h-4 w-4 text-zinc-500" />
            {t('logo.title')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${openSection === 'logo' ? 'rotate-180' : ''
              }`}
          />
        </button>

        {openSection === 'logo' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div className="flex flex-wrap items-center gap-3">
              {style.logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={style.logoDataUrl}
                  alt="Selected logo"
                  className="h-11 w-11 rounded-xl border border-zinc-200 bg-zinc-50 object-contain p-1"
                />
              )}

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50">
                <Upload className="h-3.5 w-3.5" />
                {t('logo.upload')}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>

              {style.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => handlePresetLogo('none')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('logo.remove')}
                </button>
              )}
            </div>

            {style.logoDataUrl && (
              <div className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                      <span>{t('logo.size')}</span>
                      <span className="font-mono text-zinc-800">
                        {Math.round(style.logoSize * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={0.45}
                      step={0.01}
                      value={style.logoSize}
                      onChange={(e) =>
                        onChange({
                          ...style,
                          logoSize: Number(e.target.value),
                        })
                      }
                      className="mt-1.5 w-full accent-zinc-900"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                      <span>{t('logo.margin')}</span>
                      <span className="font-mono text-zinc-800">
                        {style.logoMargin}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      step={1}
                      value={style.logoMargin}
                      onChange={(e) =>
                        onChange({
                          ...style,
                          logoMargin: Number(e.target.value),
                        })
                      }
                      className="mt-1.5 w-full accent-zinc-900"
                    />
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
                  <input
                    type="checkbox"
                    checked={style.logoHideDots}
                    onChange={(e) =>
                      onChange({
                        ...style,
                        logoHideDots: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                  />
                  {t('logo.hideDots')}
                </label>
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-600">
                  {t('logo.presets')} ({Object.keys(PRESET_LOGO_DATA_URLS).length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {(
                    ['all', 'social', 'foodWifi', 'paymentShop', 'business'] as const
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLogoCat(cat)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                        logoCat === cat
                          ? 'bg-zinc-900 text-white'
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                      }`}
                    >
                      {t(`logo.categories.${cat}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 grid max-h-[260px] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
                {logoCat === 'all' && (
                  <button
                    type="button"
                    onClick={() => handlePresetLogo('none')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                      style.logoPreset === 'none'
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-current text-[10px] opacity-70">
                      â€”
                    </span>
                    <span className="truncate">{t('logo.none')}</span>
                  </button>
                )}

                {(
                  logoCat === 'all'
                    ? LOGO_CATEGORY_GROUPS.flatMap((g) => g.logos)
                    : LOGO_CATEGORY_GROUPS.find((g) => g.id === logoCat)?.logos ?? []
                ).map((preset: BuiltInLogoId) => {
                  const selected = style.logoPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handlePresetLogo(preset)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                        selected
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={PRESET_LOGO_DATA_URLS[preset]}
                        alt={t(`logo.${preset}`)}
                        className="h-7 w-7 rounded-lg"
                      />
                      <span className="w-full truncate text-center">
                        {t(`logo.${preset}`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-zinc-500">{t('logo.hint')}</p>
          </div>
        )}
      </div>

      {/* 4. CTA Frame */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <button
          type="button"
          onClick={() => toggleSection('frame')}
          aria-expanded={openSection === 'frame'}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
            <Frame className="h-4 w-4 text-zinc-500" />
            {t('frame.title')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${openSection === 'frame' ? 'rotate-180' : ''
              }`}
          />
        </button>

        {openSection === 'frame' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div>
              <p className="text-xs font-semibold text-zinc-600">
                {t('frame.style')}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {FRAME_STYLE_OPTIONS.map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => handleSelectFrameStyle(fs)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      style.frameStyle === fs
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    {t(`frame.${fs}`)}
                  </button>
                ))}
              </div>
            </div>

            {style.frameStyle !== 'none' && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="frame-label"
                      className="block text-xs font-semibold text-zinc-600"
                    >
                      {t('frame.label')}
                    </label>
                    <input
                      id="frame-label"
                      type="text"
                      maxLength={32}
                      value={style.frameText}
                      onChange={(e) =>
                        onChange({ ...style, frameText: e.target.value })
                      }
                      placeholder={t('frame.labelPlaceholder')}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="frame-subtitle"
                      className="block text-xs font-semibold text-zinc-600"
                    >
                      {t('frame.subtitle')}
                    </label>
                    <input
                      id="frame-subtitle"
                      type="text"
                      maxLength={48}
                      value={style.frameSubtitle ?? ''}
                      onChange={(e) =>
                        onChange({ ...style, frameSubtitle: e.target.value })
                      }
                      placeholder={t('frame.subtitlePlaceholder')}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FRAME_TEXT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onChange({ ...style, frameText: preset })
                      }
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="grid gap-4 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                      <span>{t('frame.radius')}</span>
                      <span className="font-mono text-zinc-800">
                        {style.frameRadius ?? 20}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      step={2}
                      value={style.frameRadius ?? 20}
                      onChange={(e) =>
                        onChange({
                          ...style,
                          frameRadius: Number(e.target.value),
                        })
                      }
                      className="mt-1.5 w-full accent-zinc-900"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                      <span>{t('frame.borderWidth')}</span>
                      <span className="font-mono text-zinc-800">
                        {style.frameBorderWidth ?? 4}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={10}
                      step={1}
                      value={style.frameBorderWidth ?? 4}
                      onChange={(e) =>
                        onChange({
                          ...style,
                          frameBorderWidth: Number(e.target.value),
                        })
                      }
                      className="mt-1.5 w-full accent-zinc-900"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <ColorPickerField
                    label={t('frame.frameColor')}
                    value={style.frameColor}
                    onChange={(color) =>
                      onChange({ ...style, frameColor: color })
                    }
                  />
                  <ColorPickerField
                    label={t('frame.textColor')}
                    value={style.frameTextColor}
                    onChange={(color) =>
                      onChange({ ...style, frameTextColor: color })
                    }
                  />
                  <ColorPickerField
                    label={t('frame.accentColor')}
                    value={style.frameAccentColor || '#ffffff'}
                    onChange={(color) =>
                      onChange({ ...style, frameAccentColor: color })
                    }
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 5. Ready-to-Use Templates Gallery (32 presets, positioned at bottom) */}
      {onApplyTemplate && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <button
            type="button"
            onClick={() => toggleSection('templates')}
            aria-expanded={openSection === 'templates'}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-zinc-50"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-800">
              <LayoutTemplate className="h-4 w-4 text-amber-600" />
              <span>{t('templates.title')}</span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {QR_TEMPLATES.length}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition-transform ${
                openSection === 'templates' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSection === 'templates' && (
            <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
              <TemplateGallery
                activeTemplateId={activeTemplateId}
                onApplyTemplate={onApplyTemplate}
                onClearTemplate={onReset}
              />

              {/* Quick Customize Bar right inside Templates panel */}
              {(activeTemplateId || style.frameStyle !== 'none') && (
                <div className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-900">
                      {t('templates.quickEditTitle')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPopupTab('frame')}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-900"
                      >
                        {t('templates.jumpFrame')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPopupTab('logo')}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-900"
                      >
                        {t('templates.jumpLogo')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPopupTab('colors')}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-900"
                      >
                        {t('templates.jumpColors')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPopupTab('shapes')}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:text-zinc-900"
                      >
                        {t('templates.jumpShapes')}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600">
                        {t('frame.label')}
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={style.frameText}
                        onChange={(e) =>
                          onChange({ ...style, frameText: e.target.value })
                        }
                        placeholder={t('frame.labelPlaceholder')}
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600">
                        {t('frame.subtitle')}
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={style.frameSubtitle ?? ''}
                        onChange={(e) =>
                          onChange({ ...style, frameSubtitle: e.target.value })
                        }
                        placeholder={t('frame.subtitlePlaceholder')}
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <ColorPickerField
                      label={t('frame.frameColor')}
                      value={style.frameColor}
                      onChange={(color) =>
                        onChange({ ...style, frameColor: color })
                      }
                    />
                    <ColorPickerField
                      label={t('frame.textColor')}
                      value={style.frameTextColor}
                      onChange={(color) =>
                        onChange({ ...style, frameTextColor: color })
                      }
                    />
                    <ColorPickerField
                      label={t('frame.accentColor')}
                      value={style.frameAccentColor || '#ffffff'}
                      onChange={(color) =>
                        onChange({ ...style, frameAccentColor: color })
                      }
                    />
                    <ColorPickerField
                      label={t('colors.foreground')}
                      value={
                        style.colorMode === 'gradient'
                          ? style.gradientStart
                          : style.foregroundColor
                      }
                      onChange={(color) =>
                        onChange({
                          ...style,
                          colorMode: 'solid',
                          foregroundColor: color,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Customize Popup Modal (opens when clicking Border / Logo / Colors / Shapes from Templates) */}
      {popupTab && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPopupTab(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header + Tab Switcher */}
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'frame', label: t('templates.jumpFrame') },
                    { id: 'logo', label: t('templates.jumpLogo') },
                    { id: 'colors', label: t('templates.jumpColors') },
                    { id: 'shapes', label: t('templates.jumpShapes') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPopupTab(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      popupTab === tab.id
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPopupTab(null)}
                aria-label="Close"
                className="ml-2 rounded-xl p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto px-5 py-4">
              {popupTab === 'frame' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {FRAME_STYLE_OPTIONS.map((fs) => (
                      <button
                        key={fs}
                        type="button"
                        onClick={() => handleSelectFrameStyle(fs)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                          style.frameStyle === fs
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        {t(`frame.${fs}`)}
                      </button>
                    ))}
                  </div>

                  {style.frameStyle !== 'none' && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-600">
                            {t('frame.label')}
                          </label>
                          <input
                            type="text"
                            maxLength={32}
                            value={style.frameText}
                            onChange={(e) =>
                              onChange({ ...style, frameText: e.target.value })
                            }
                            placeholder={t('frame.labelPlaceholder')}
                            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-600">
                            {t('frame.subtitle')}
                          </label>
                          <input
                            type="text"
                            maxLength={48}
                            value={style.frameSubtitle ?? ''}
                            onChange={(e) =>
                              onChange({
                                ...style,
                                frameSubtitle: e.target.value,
                              })
                            }
                            placeholder={t('frame.subtitlePlaceholder')}
                            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5 sm:grid-cols-2">
                        <div>
                          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                            <span>{t('frame.radius')}</span>
                            <span className="font-mono text-zinc-800">
                              {style.frameRadius ?? 20}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={36}
                            step={2}
                            value={style.frameRadius ?? 20}
                            onChange={(e) =>
                              onChange({
                                ...style,
                                frameRadius: Number(e.target.value),
                              })
                            }
                            className="mt-1.5 w-full accent-zinc-900"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                            <span>{t('frame.borderWidth')}</span>
                            <span className="font-mono text-zinc-800">
                              {style.frameBorderWidth ?? 4}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={2}
                            max={10}
                            step={1}
                            value={style.frameBorderWidth ?? 4}
                            onChange={(e) =>
                              onChange({
                                ...style,
                                frameBorderWidth: Number(e.target.value),
                              })
                            }
                            className="mt-1.5 w-full accent-zinc-900"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <ColorPickerField
                          label={t('frame.frameColor')}
                          value={style.frameColor}
                          onChange={(color) =>
                            onChange({ ...style, frameColor: color })
                          }
                        />
                        <ColorPickerField
                          label={t('frame.textColor')}
                          value={style.frameTextColor}
                          onChange={(color) =>
                            onChange({ ...style, frameTextColor: color })
                          }
                        />
                        <ColorPickerField
                          label={t('frame.accentColor')}
                          value={style.frameAccentColor || '#ffffff'}
                          onChange={(color) =>
                            onChange({ ...style, frameAccentColor: color })
                          }
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {popupTab === 'logo' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50">
                      <Upload className="h-3.5 w-3.5" />
                      {t('logo.upload')}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {style.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => handlePresetLogo('none')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('logo.remove')}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['all', 'social', 'foodWifi', 'paymentShop', 'business'] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setLogoCat(cat)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          logoCat === cat
                            ? 'bg-zinc-900 text-white'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                        }`}
                      >
                        {t(`logo.categories.${cat}`)}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {logoCat === 'all' && (
                      <button
                        type="button"
                        onClick={() => handlePresetLogo('none')}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                          style.logoPreset === 'none'
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-current text-[10px] opacity-70">
                          â€”
                        </span>
                        <span className="truncate">{t('logo.none')}</span>
                      </button>
                    )}

                    {(
                      logoCat === 'all'
                        ? LOGO_CATEGORY_GROUPS.flatMap((g) => g.logos)
                        : LOGO_CATEGORY_GROUPS.find((g) => g.id === logoCat)
                            ?.logos ?? []
                    ).map((preset: BuiltInLogoId) => {
                      const selected = style.logoPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handlePresetLogo(preset)}
                          className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                            selected
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={PRESET_LOGO_DATA_URLS[preset]}
                            alt={t(`logo.${preset}`)}
                            className="h-7 w-7 rounded-lg"
                          />
                          <span className="w-full truncate text-center">
                            {t(`logo.${preset}`)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {popupTab === 'colors' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-600">
                      {t('colors.mode')}
                    </span>
                    <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => onChange({ ...style, colorMode: 'solid' })}
                        className={`rounded-md px-3 py-1 transition ${
                          style.colorMode === 'solid'
                            ? 'bg-white text-zinc-900 shadow-sm'
                            : 'text-zinc-500'
                        }`}
                      >
                        {t('colors.solid')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...style, colorMode: 'gradient' })
                        }
                        className={`rounded-md px-3 py-1 transition ${
                          style.colorMode === 'gradient'
                            ? 'bg-white text-zinc-900 shadow-sm'
                            : 'text-zinc-500'
                        }`}
                      >
                        {t('colors.gradient')}
                      </button>
                    </div>
                  </div>

                  {style.colorMode === 'solid' ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <ColorPickerField
                        label={t('colors.foreground')}
                        value={style.foregroundColor}
                        onChange={(color) =>
                          onChange({ ...style, foregroundColor: color })
                        }
                      />
                      <ColorPickerField
                        label={t('colors.background')}
                        value={style.backgroundColor}
                        onChange={(color) =>
                          onChange({ ...style, backgroundColor: color })
                        }
                      />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <ColorPickerField
                          label={t('colors.gradientStart')}
                          value={style.gradientStart}
                          onChange={(color) =>
                            onChange({ ...style, gradientStart: color })
                          }
                        />
                        <ColorPickerField
                          label={t('colors.gradientEnd')}
                          value={style.gradientEnd}
                          onChange={(color) =>
                            onChange({ ...style, gradientEnd: color })
                          }
                        />
                        <ColorPickerField
                          label={t('colors.background')}
                          value={style.backgroundColor}
                          onChange={(color) =>
                            onChange({ ...style, backgroundColor: color })
                          }
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                          <span>{t('colors.gradientAngle')}</span>
                          <span className="font-mono text-zinc-800">
                            {style.gradientAngle}Â°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={15}
                          value={style.gradientAngle}
                          onChange={(e) =>
                            onChange({
                              ...style,
                              gradientAngle: Number(e.target.value),
                            })
                          }
                          className="mt-1.5 w-full accent-zinc-900"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {popupTab === 'shapes' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-zinc-600">
                      {t('shapes.dots')}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {DOT_STYLE_OPTIONS.map((dot) => (
                        <button
                          key={dot}
                          type="button"
                          onClick={() => onChange({ ...style, dotType: dot })}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            style.dotType === dot
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          {t(`shapes.styles.${dot}`)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-zinc-600">
                        {t('shapes.cornerSquare')}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {CORNER_SQUARE_OPTIONS.map((cs) => (
                          <button
                            key={cs}
                            type="button"
                            onClick={() =>
                              onChange({ ...style, cornerSquareType: cs })
                            }
                            className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                              style.cornerSquareType === cs
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                            }`}
                          >
                            {t(`shapes.styles.${cs}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-600">
                        {t('shapes.cornerDot')}
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {CORNER_DOT_OPTIONS.map((cd) => (
                          <button
                            key={cd}
                            type="button"
                            onClick={() =>
                              onChange({ ...style, cornerDotType: cd })
                            }
                            className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                              style.cornerDotType === cd
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                            }`}
                          >
                            {t(`shapes.styles.${cd}`)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-zinc-100 bg-zinc-50/70 px-5 py-3">
              <button
                type="button"
                onClick={() => setPopupTab(null)}
                className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800"
              >
                {t('templates.done')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ColorPickerFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorPickerField({ label, value, onChange }: ColorPickerFieldProps) {
  return (
    <div>
      <span className="block text-xs font-semibold text-zinc-600">{label}</span>
      <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
              onChange(v);
            }
          }}
          className="w-full font-mono text-xs uppercase text-zinc-800 focus:outline-none"
        />
      </div>
    </div>
  );
}
