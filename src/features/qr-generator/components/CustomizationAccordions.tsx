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
  RotateCcw,
  Upload,
  Trash2,
} from 'lucide-react';
import {
  CORNER_DOT_OPTIONS,
  CORNER_SQUARE_OPTIONS,
  DOT_STYLE_OPTIONS,
  FRAME_TEXT_PRESETS,
  PRESET_LOGO_DATA_URLS,
} from '../constants';
import type {
  FrameStyle,
  ImageQrMode,
  PresetLogoId,
  QrStyleConfig,
} from '../types';

interface CustomizationAccordionsProps {
  style: QrStyleConfig;
  onChange: (next: QrStyleConfig) => void;
  onReset: () => void;
}

type SectionKey = 'imageQr' | 'colors' | 'shapes' | 'logo' | 'frame';

export function CustomizationAccordions({
  style,
  onChange,
  onReset,
}: CustomizationAccordionsProps) {
  const t = useTranslations('studio.customize');
  const [openSection, setOpenSection] = useState<SectionKey | null>('colors');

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

      {/* 0. Image / Logo as QR Code (Artistic Halftone / Mask) */}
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
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSection === 'imageQr' ? 'rotate-180' : ''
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
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          style.imageQrMode === m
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
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSection === 'colors' ? 'rotate-180' : ''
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
                  onClick={() => onChange({ ...style, colorMode: 'gradient' })}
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
                      {style.gradientAngle}°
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
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSection === 'shapes' ? 'rotate-180' : ''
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
                      onClick={() => onChange({ ...style, cornerDotType: cd })}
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
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSection === 'logo' ? 'rotate-180' : ''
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
              <p className="text-xs font-semibold text-zinc-600">
                {t('logo.presets')}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {(
                  [
                    'none',
                    'wifi',
                    'instagram',
                    'line',
                    'promptpay',
                    'facebook',
                    'tiktok',
                    'youtube',
                    'whatsapp',
                  ] as const
                ).map((preset) => {
                  const selected = style.logoPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handlePresetLogo(preset)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-[11px] font-semibold transition ${
                        selected
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                      }`}
                    >
                      {preset === 'none' ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-current text-[10px] opacity-70">
                          —
                        </span>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={PRESET_LOGO_DATA_URLS[preset]}
                          alt={t(`logo.${preset}`)}
                          className="h-7 w-7 rounded-lg"
                        />
                      )}
                      <span className="truncate">{t(`logo.${preset}`)}</span>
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
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSection === 'frame' ? 'rotate-180' : ''
            }`}
          />
        </button>

        {openSection === 'frame' && (
          <div className="space-y-4 border-t border-zinc-100 px-4 py-4">
            <div className="grid grid-cols-3 gap-2">
              {(['none', 'bottom', 'top'] as FrameStyle[]).map((fs) => (
                <button
                  key={fs}
                  type="button"
                  onClick={() => onChange({ ...style, frameStyle: fs })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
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
                    maxLength={28}
                    value={style.frameText}
                    onChange={(e) =>
                      onChange({ ...style, frameText: e.target.value })
                    }
                    placeholder={t('frame.labelPlaceholder')}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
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
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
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
                </div>
              </>
            )}
          </div>
        )}
      </div>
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
