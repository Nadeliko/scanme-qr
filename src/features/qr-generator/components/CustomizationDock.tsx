'use client';

import { useState, type ChangeEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import {
  Crop,
  Palette,
  Shapes,
  Image as ImageIcon,
  Sparkles,
  Frame,
  LayoutTemplate,
  Link2,
  PenTool,
  RotateCcw,
  Upload,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { PhotoCropModal } from '@/features/design-workspace/components/PhotoCropModal';
import {
  DEFAULT_PHOTO_FRAME_STATE,
  renderCroppedPhotoDataUrl,
} from '@/features/design-workspace/photoFrames';
import type { PhotoFrameState } from '@/features/design-workspace/types';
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
import type {
  BuiltInLogoId,
  FrameStyle,
  ImageQrMode,
  PresetLogoId,
  QrContentType,
  QrStyleConfig,
} from '../types';
import { TemplateGallery } from './TemplateGallery';

export type CustomizeTabKey =
  | 'data'
  | 'templates'
  | 'colors'
  | 'shapes'
  | 'logo'
  | 'frame'
  | 'imageQr';

interface CustomizationDockProps {
  variant: 'desktop' | 'mobile';
  activeTab: CustomizeTabKey | null;
  onSelectTab: (tab: CustomizeTabKey | null) => void;
  style: QrStyleConfig;
  onChange: (next: QrStyleConfig) => void;
  onReset: () => void;
  activeTemplateId?: string | null;
  onApplyTemplate?: (
    style: QrStyleConfig,
    templateId: string,
    suggestedType: QrContentType
  ) => void;
  onOpenDesignWorkspace?: () => void;
  hideTemplatesTab?: boolean;
  qrDataPanel?: ReactNode;
}

const LIGHT_CARD_FRAMES = new Set<FrameStyle>([
  'card',
  'polaroid',
  'ticket',
  'double',
]);

const RAIL_ITEMS: Array<{
  id: CustomizeTabKey;
  icon: LucideIcon;
}> = [
  { id: 'templates', icon: LayoutTemplate },
  { id: 'colors', icon: Palette },
  { id: 'shapes', icon: Shapes },
  { id: 'logo', icon: ImageIcon },
  { id: 'frame', icon: Frame },
  { id: 'imageQr', icon: Sparkles },
];

export function CustomizationDock({
  variant,
  activeTab,
  onSelectTab,
  style,
  onChange,
  onReset,
  activeTemplateId = null,
  onApplyTemplate,
  onOpenDesignWorkspace,
  hideTemplatesTab = false,
  qrDataPanel,
}: CustomizationDockProps) {
  const t = useTranslations('studio.customize');
  const [logoCat, setLogoCat] = useState<'all' | LogoCategoryId>('all');
  const [logoOriginalSrc, setLogoOriginalSrc] = useState<string | null>(null);
  const [logoCropState, setLogoCropState] = useState<PhotoFrameState>(
    DEFAULT_PHOTO_FRAME_STATE
  );
  const [logoCropModalOpen, setLogoCropModalOpen] = useState(false);
  const baseRailItems = hideTemplatesTab
    ? RAIL_ITEMS.filter((item) => item.id !== 'templates')
    : RAIL_ITEMS;
  const visibleRailItems: Array<{ id: CustomizeTabKey; icon: LucideIcon }> =
    qrDataPanel
      ? [{ id: 'data', icon: Link2 }, ...baseRailItems]
      : baseRailItems;

  const toggleTab = (id: CustomizeTabKey) => {
    onSelectTab(activeTab === id ? null : id);
  };

  const handleSelectFrameStyle = (nextFrame: FrameStyle) => {
    const prevWasLight = LIGHT_CARD_FRAMES.has(style.frameStyle);
    const nextIsLight = LIGHT_CARD_FRAMES.has(nextFrame);
    let nextTextColor = style.frameTextColor;

    if (
      nextIsLight &&
      !prevWasLight &&
      nextTextColor.toLowerCase() === '#ffffff'
    ) {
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

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoOriginalSrc(reader.result);
        setLogoCropState(DEFAULT_PHOTO_FRAME_STATE);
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

  const handleApplyLogoCrop = async (
    nextState: PhotoFrameState,
    nextPhotoSrc?: string
  ) => {
    const source = nextPhotoSrc ?? logoOriginalSrc ?? style.logoDataUrl;
    setLogoCropModalOpen(false);
    if (!source) return;
    setLogoOriginalSrc(source);
    setLogoCropState(nextState);
    const rendered = await renderCroppedPhotoDataUrl(source, nextState, 512);
    onChange({
      ...style,
      logoPreset: 'custom',
      logoDataUrl: rendered,
    });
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
      setLogoOriginalSrc(null);
      setLogoCropState(DEFAULT_PHOTO_FRAME_STATE);
      onChange({ ...style, logoPreset: 'none', logoDataUrl: null });
      return;
    }
    if (preset === 'custom') return;
    setLogoOriginalSrc(PRESET_LOGO_DATA_URLS[preset]);
    setLogoCropState(DEFAULT_PHOTO_FRAME_STATE);
    onChange({
      ...style,
      logoPreset: preset,
      logoDataUrl: PRESET_LOGO_DATA_URLS[preset],
    });
  };

  const isModified = (id: CustomizeTabKey): boolean => {
    switch (id) {
      case 'data':
        return false;
      case 'templates':
        return activeTemplateId !== null;
      case 'colors':
        return (
          style.colorMode === 'gradient' ||
          style.foregroundColor.toLowerCase() !== '#09090b' ||
          style.backgroundColor.toLowerCase() !== '#ffffff'
        );
      case 'shapes':
        return (
          style.dotType !== 'rounded' ||
          style.cornerSquareType !== 'extra-rounded' ||
          style.cornerDotType !== 'dot'
        );
      case 'logo':
        return Boolean(style.logoDataUrl);
      case 'frame':
        return style.frameStyle !== 'none';
      case 'imageQr':
        return Boolean(style.imageQrDataUrl);
    }
  };

  const getPanelTitle = (tab: CustomizeTabKey): string => {
    switch (tab) {
      case 'data':
        return t('data.title');
      case 'templates':
        return t('templates.title');
      case 'colors':
        return t('colors.title');
      case 'shapes':
        return t('shapes.title');
      case 'logo':
        return t('logo.title');
      case 'frame':
        return t('frame.title');
      case 'imageQr':
        return t('imageQr.title');
    }
  };

  const renderPanelBody = (tab: CustomizeTabKey) => {
    if (tab === 'data') {
      return qrDataPanel ?? null;
    }

    if (tab === 'templates') {
      return (
        <div className="space-y-4">
          {onApplyTemplate && (
            <TemplateGallery
              activeTemplateId={activeTemplateId}
              onApplyTemplate={onApplyTemplate}
              onClearTemplate={onReset}
            />
          )}

          {(activeTemplateId || style.frameStyle !== 'none') && (
            <div className="space-y-3 rounded-2xl border border-orange-200/80 bg-orange-50/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold text-zinc-800">
                  {t('templates.quickEditTitle')}
                </span>
                <div className="flex flex-wrap gap-1">
                  {(['frame', 'logo', 'colors', 'shapes'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onSelectTab(k)}
                      className="rounded-lg border border-orange-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-orange-700 transition hover:bg-orange-50"
                    >
                      {t(`rail.${k}`)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <input
                  type="text"
                  maxLength={32}
                  value={style.frameText}
                  onChange={(e) =>
                    onChange({ ...style, frameText: e.target.value })
                  }
                  placeholder={t('frame.labelPlaceholder')}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={48}
                  value={style.frameSubtitle ?? ''}
                  onChange={(e) =>
                    onChange({ ...style, frameSubtitle: e.target.value })
                  }
                  placeholder={t('frame.subtitlePlaceholder')}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      );
    }

    if (tab === 'colors') {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-600">
              {t('colors.mode')}
            </span>
            <div className="inline-flex rounded-lg border border-orange-100 bg-orange-50/60 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onChange({ ...style, colorMode: 'solid' })}
                className={`rounded-md px-3 py-1 transition ${
                  style.colorMode === 'solid'
                    ? 'bg-white text-orange-600 shadow-sm'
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
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                {t('colors.gradient')}
              </button>
            </div>
          </div>

          {style.colorMode === 'solid' ? (
            <div className="grid gap-3 sm:grid-cols-2">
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
            <div className="space-y-3">
              <div className="grid gap-3">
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
                  className="mt-1.5 w-full accent-orange-500"
                />
              </div>
            </div>
          )}

          {/* Thai Heritage Color Presets (High-Contrast) */}
          <div className="border-t border-zinc-100 pt-3">
            <p className="text-[11px] font-bold text-zinc-600">
              Thai Heritage · ชุดสีไทย
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  {
                    id: 'gold',
                    label: 'ทองคำเปลว · Gold',
                    preview: 'linear-gradient(135deg, #F3D06B, #C5A059)',
                    apply: () =>
                      onChange({
                        ...style,
                        colorMode: 'gradient',
                        gradientStart: '#F3D06B',
                        gradientEnd: '#C5A059',
                        gradientAngle: 135,
                        backgroundColor: '#141414',
                      }),
                  },
                  {
                    id: 'indigo',
                    label: 'ครามสยาม · Indigo',
                    preview: '#264653',
                    apply: () =>
                      onChange({
                        ...style,
                        colorMode: 'solid',
                        foregroundColor: '#264653',
                        backgroundColor: '#F7F4EB',
                      }),
                  },
                  {
                    id: 'vermilion',
                    label: 'ชาดไทย · Vermilion',
                    preview: '#7A1C1C',
                    apply: () =>
                      onChange({
                        ...style,
                        colorMode: 'solid',
                        foregroundColor: '#7A1C1C',
                        backgroundColor: '#FAF6EE',
                      }),
                  },
                  {
                    id: 'celadon',
                    label: 'ศิลาดล · Celadon',
                    preview: '#24423A',
                    apply: () =>
                      onChange({
                        ...style,
                        colorMode: 'solid',
                        foregroundColor: '#24423A',
                        backgroundColor: '#E8F0EC',
                      }),
                  },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={preset.apply}
                  className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-left text-[11px] font-semibold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50/40"
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                    style={{ background: preset.preview }}
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'shapes') {
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-zinc-600">
              {t('shapes.dots')}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {DOT_STYLE_OPTIONS.map((dot) => (
                <button
                  key={dot}
                  type="button"
                  onClick={() => onChange({ ...style, dotType: dot })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    style.dotType === dot
                      ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
                  }`}
                >
                  {t(`shapes.styles.${dot}`)}
                </button>
              ))}
            </div>
          </div>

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
                      ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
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
                      ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
                  }`}
                >
                  {t(`shapes.styles.${cd}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'logo') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {style.logoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={style.logoDataUrl}
                alt="Selected logo"
                className="h-10 w-10 rounded-xl border border-zinc-200 bg-zinc-50 object-contain p-1"
              />
            )}

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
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
                onClick={() => setLogoCropModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
              >
                <Crop className="h-3.5 w-3.5" />
                {t('logo.crop')}
              </button>
            )}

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
            <div className="space-y-3 rounded-xl border border-orange-100 bg-orange-50/40 p-3">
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
                  className="mt-1.5 w-full accent-orange-500"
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
                  className="mt-1.5 w-full accent-orange-500"
                />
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
                  className="h-4 w-4 rounded border-zinc-300 accent-orange-500"
                />
                {t('logo.hideDots')}
              </label>
            </div>
          )}

          <div>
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
                      ? 'bg-orange-500 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                >
                  {t(`logo.categories.${cat}`)}
                </button>
              ))}
            </div>

            <div className="mt-2.5 grid max-h-[260px] grid-cols-4 gap-1.5 overflow-y-auto pr-1">
              {logoCat === 'all' && (
                <button
                  type="button"
                  onClick={() => handlePresetLogo('none')}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                    style.logoPreset === 'none'
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-current text-[10px] opacity-70">
                    —
                  </span>
                  <span className="truncate">{t('logo.none')}</span>
                </button>
              )}

              {(
                logoCat === 'all'
                  ? LOGO_CATEGORY_GROUPS.flatMap((g) => g.logos)
                  : LOGO_CATEGORY_GROUPS.find((g) => g.id === logoCat)?.logos ??
                    []
              ).map((preset: BuiltInLogoId) => {
                const selected = style.logoPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetLogo(preset)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition ${
                      selected
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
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

          <p className="text-[11px] text-zinc-500">{t('logo.hint')}</p>
        </div>
      );
    }

    if (tab === 'frame') {
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-zinc-600">
              {t('frame.style')}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {FRAME_STYLE_OPTIONS.map((fs) => (
                <button
                  key={fs}
                  type="button"
                  onClick={() => handleSelectFrameStyle(fs)}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition ${
                    style.frameStyle === fs
                      ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
                  }`}
                >
                  {t(`frame.${fs}`)}
                </button>
              ))}
            </div>
          </div>

          {style.frameStyle !== 'none' && (
            <>
              <div className="space-y-2.5">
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
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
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
                      onChange({ ...style, frameSubtitle: e.target.value })
                    }
                    placeholder={t('frame.subtitlePlaceholder')}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {FRAME_TEXT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChange({ ...style, frameText: preset })}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10px] font-semibold text-zinc-600 transition hover:border-orange-300 hover:text-orange-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="space-y-3 rounded-xl border border-orange-100 bg-orange-50/40 p-3">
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
                    className="mt-1.5 w-full accent-orange-500"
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
                    className="mt-1.5 w-full accent-orange-500"
                  />
                </div>
              </div>

              <div className="grid gap-3">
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
      );
    }

    // imageQr
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {style.imageQrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={style.imageQrDataUrl}
              alt="Image QR source"
              className="h-11 w-11 rounded-xl border border-zinc-200 bg-zinc-50 object-cover"
            />
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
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
              onClick={() => onChange({ ...style, imageQrDataUrl: null })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('imageQr.remove')}
            </button>
          )}
        </div>

        {style.imageQrDataUrl && (
          <div className="space-y-3 rounded-xl border border-orange-100 bg-orange-50/40 p-3">
            <div>
              <span className="block text-xs font-semibold text-zinc-600">
                {t('imageQr.mode')}
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {(['halftone', 'mask'] as ImageQrMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChange({ ...style, imageQrMode: m })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      style.imageQrMode === m
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-200'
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
                className="mt-1.5 w-full accent-orange-500"
              />
            </div>
          </div>
        )}

        <p className="text-[11px] text-zinc-500">{t('imageQr.hint')}</p>
      </div>
    );
  };

  // =========================================================================
  // DESKTOP: Canva-style Right Vertical Icon Rail + Slide-out Panel
  // =========================================================================
  if (variant === 'desktop') {
    return (
      <div className="hidden items-start gap-3.5 lg:flex">
        {/* Expandable Panel (opens cleanly beside QR Preview & Icon Rail) */}
        {activeTab && (
          <div className="flex max-h-[calc(100vh-6rem)] w-[360px] shrink-0 flex-col overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-lg shadow-orange-950/5 xl:w-[410px]">
            <div className="flex items-center justify-between border-b border-orange-100/80 bg-orange-50/30 px-5 py-4">
              <span className="text-sm font-extrabold tracking-wide text-zinc-900">
                {getPanelTitle(activeTab)}
              </span>
              <button
                type="button"
                onClick={() => onSelectTab(null)}
                aria-label={t('rail.close')}
                className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-orange-100/70 hover:text-orange-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 no-scrollbar">
              {renderPanelBody(activeTab)}
            </div>
          </div>
        )}

        {/* Canva-style Vertical Icon Rail */}
        <aside
          aria-label={t('heading')}
          className="flex w-[88px] shrink-0 flex-col items-center gap-1.5 rounded-3xl border border-orange-100 bg-white p-2.5 shadow-studio"
        >
          {onOpenDesignWorkspace && (
            <>
              <button
                type="button"
                onClick={onOpenDesignWorkspace}
                className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-orange-500 to-amber-500 px-1.5 py-3 text-xs font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600 active:scale-95"
              >
                <PenTool className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate leading-tight">
                  {t('rail.design')}
                </span>
              </button>
              <div className="my-0.5 h-px w-10 bg-orange-100" />
            </>
          )}

          {visibleRailItems.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            const dot = isModified(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleTab(id)}
                aria-pressed={active}
                className={`relative flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl px-1.5 py-3 text-xs font-bold transition ${
                  active
                    ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/25'
                    : 'text-zinc-600 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate leading-tight">
                  {t(`rail.${id}`)}
                </span>
                {dot && !active && (
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-orange-500" />
                )}
              </button>
            );
          })}

          <div className="my-1 h-px w-10 bg-orange-100" />

          <button
            type="button"
            onClick={onReset}
            title={t('reset')}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2.5 text-xs font-semibold text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('rail.reset')}</span>
          </button>
        </aside>

        {logoCropModalOpen && (logoOriginalSrc || style.logoDataUrl) && (
          <PhotoCropModal
            isOpen
            photoSrc={logoOriginalSrc || style.logoDataUrl || ''}
            initialState={logoCropState}
            onCancel={() => setLogoCropModalOpen(false)}
            onApply={(nextState, nextSrc) =>
              void handleApplyLogoCrop(nextState, nextSrc)
            }
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // MOBILE: Clean 2-Row Icon Grid Below QR (4 cols x 2 rows) + Bottom Sheet
  // =========================================================================
  return (
    <div className="mt-3 lg:hidden">
      {/* Clean 2-row 4-column grid on mobile so every button is large, clear, and easy to tap */}
      <div
        className={`grid gap-1.5 ${
          hideTemplatesTab ? 'grid-cols-3' : 'grid-cols-4'
        }`}
      >
        {onOpenDesignWorkspace && (
          <button
            type="button"
            onClick={onOpenDesignWorkspace}
            className="flex flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-orange-500 to-amber-500 px-1.5 py-2.5 text-[11px] font-extrabold text-white shadow-sm shadow-orange-500/25 transition active:scale-95"
          >
            <PenTool className="h-4 w-4 shrink-0" />
            <span className="max-w-full truncate leading-tight">
              {t('rail.design')}
            </span>
          </button>
        )}

        {visibleRailItems.map(({ id, icon: Icon }) => {
          const active = activeTab === id;
          const dot = isModified(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleTab(id)}
              aria-pressed={active}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2.5 text-[11px] font-bold transition ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-500/20'
                  : 'border-orange-100 bg-orange-50/35 text-zinc-700 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate leading-tight">
                {t(`rail.${id}`)}
              </span>
              {dot && !active && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-orange-500" />
              )}
            </button>
          );
        })}

        {/* Reset button fills the 8th slot cleanly in the 4x2 mobile grid */}
        <button
          type="button"
          onClick={onReset}
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-1.5 py-2.5 text-[11px] font-semibold text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800"
        >
          <RotateCcw className="h-4 w-4 shrink-0" />
          <span className="max-w-full truncate leading-tight">
            {t('rail.reset')}
          </span>
        </button>
      </div>

      {/* Canva-Mobile-style Bottom Sheet Drawer (keeps QR visible above while customizing!) */}
      {activeTab && (
        <>
          <div
            className="fixed inset-0 z-40 bg-zinc-950/20"
            onClick={() => onSelectTab(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={getPanelTitle(activeTab)}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[58dvh] flex-col overflow-hidden rounded-t-3xl border-t border-orange-200 bg-white shadow-[0_-14px_40px_rgba(0,0,0,0.16)]"
          >
            {/* Drag handle + Header + Quick Tab Switcher */}
            <div className="shrink-0 border-b border-orange-100/80 bg-orange-50/40 px-4 pb-2.5 pt-2">
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-orange-200" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-zinc-900">
                  {getPanelTitle(activeTab)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:border-orange-200 hover:text-orange-600"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t('rail.reset')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab(null)}
                    aria-label={t('rail.close')}
                    className="rounded-xl bg-white p-1.5 text-zinc-500 shadow-sm hover:text-orange-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick icon switcher inside sheet */}
              <div
                className={`mt-2 grid gap-1 ${
                  visibleRailItems.length === 5 ? 'grid-cols-5' : 'grid-cols-6'
                }`}
              >
                {visibleRailItems.map(({ id, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectTab(id)}
                      className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                        active
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'bg-white/80 text-zinc-600 hover:bg-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="max-w-full truncate">
                        {t(`rail.${id}`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {renderPanelBody(activeTab)}
            </div>
          </div>
        </>
      )}

      {logoCropModalOpen && (logoOriginalSrc || style.logoDataUrl) && (
        <PhotoCropModal
          isOpen
          photoSrc={logoOriginalSrc || style.logoDataUrl || ''}
          initialState={logoCropState}
          onCancel={() => setLogoCropModalOpen(false)}
          onApply={(nextState, nextSrc) =>
            void handleApplyLogoCrop(nextState, nextSrc)
          }
        />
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
      <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 focus-within:border-orange-500">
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
