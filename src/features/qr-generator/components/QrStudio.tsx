'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import {
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileCode2,
  FileImage,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AdSlot } from '@/components/monetization/AdSlot';
import { PostDownloadModal } from '@/components/monetization/PostDownloadModal';
import { useAuth } from '@/features/auth/AuthContext';
import type { SavedQrItem } from '@/features/auth/types';
import {
  findUnifiedTemplate,
  renderUnifiedTemplatePreview,
} from '@/features/design-workspace/unifiedTemplates';
import { DynamicUpgradeModal } from '@/features/dynamic-qr/DynamicUpgradeModal';
import type { DynamicQrItem } from '@/features/dynamic-qr/types';
import { Link } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics/trackEvent';
import {
  DEFAULT_QR_FALLBACK_URL,
  INITIAL_FORM_STATE,
  INITIAL_STYLE_CONFIG,
} from '../constants';
import { useDebounce } from '../hooks/useDebounce';
import type {
  ContrastReport,
  ExportFormat,
  QrContentType,
  QrFormState,
  QrStyleConfig,
} from '../types';
import { evaluateScannability } from '../utils/contrastChecker';
import { generateExportFile, type ExportResult } from '../utils/exportQr';
import {
  hydrateFormFromSavedQr,
  RESTORE_QR_STORAGE_KEY,
} from '../utils/hydrateForm';
import { buildQrPayload } from '../utils/payloadBuilder';
import {
  CustomizationDock,
  type CustomizeTabKey,
} from './CustomizationDock';
import { QrInputForm } from './QrInputForm';
import {
  QrPreviewCanvas,
  type QrPreviewCanvasHandle,
} from './QrPreviewCanvas';
import { QrTypeTabs } from './QrTypeTabs';
import { ScannabilityMeter } from './ScannabilityMeter';
import { SeoGuideAndFaq } from './SeoGuideAndFaq';
import { StaticDynamicToggle } from './StaticDynamicToggle';

const GEO_CACHE_KEY = 'pureqr_is_thai_ip';

const DesignWorkspaceModal = dynamic(
  () =>
    import('@/features/design-workspace/components/DesignWorkspaceModal').then(
      (mod) => mod.DesignWorkspaceModal
    ),
  { ssr: false }
);

export function QrStudio() {
  const t = useTranslations('studio');
  const tWs = useTranslations('workspace');
  const locale = useLocale();
  const { user, isAdmin, isPremium, openAuthModal } = useAuth();

  const [qrMode, setQrMode] = useState<'static' | 'dynamic'>('static');
  const [activeType, setActiveType] = useState<QrContentType>('url');
  const [isThaiIp, setIsThaiIp] = useState(false);
  const [formState, setFormState] = useState<QrFormState>(INITIAL_FORM_STATE);
  const [styleConfig, setStyleConfig] =
    useState<QrStyleConfig>(INITIAL_STYLE_CONFIG);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [restoredCanvasJson, setRestoredCanvasJson] = useState<string | null>(
    null
  );
  const [activeCustomizeTab, setActiveCustomizeTab] =
    useState<CustomizeTabKey | null>(null);

  // Dynamic QR mode state (Premium / Admin)
  const [dynLabel, setDynLabel] = useState('');
  const [dynTargetUrl, setDynTargetUrl] = useState('');
  const [dynCreating, setDynCreating] = useState(false);
  const [dynError, setDynError] = useState<string | null>(null);
  const [activeDynamicQr, setActiveDynamicQr] = useState<DynamicQrItem | null>(
    null
  );
  const [copiedShortUrl, setCopiedShortUrl] = useState(false);
  const [origin, setOrigin] = useState('');

  const [dynamicModalOpen, setDynamicModalOpen] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [activeExportFormat, setActiveExportFormat] =
    useState<ExportFormat>('png');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [unifiedPreviewUrl, setUnifiedPreviewUrl] = useState<string | null>(
    null
  );
  const [imageContrastReport, setImageContrastReport] =
    useState<ContrastReport | null>(null);

  const previewRef = useRef<QrPreviewCanvasHandle | null>(null);
  const downloadMenuRef = useRef<HTMLDivElement | null>(null);

  // Close Download dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(e.target as Node)
      ) {
        setDownloadMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDownloadMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [downloadMenuOpen]);

  // Restore saved QR item if the user clicked "Open in Generator" from Dashboard
  useEffect(() => {
    const raw = window.sessionStorage.getItem(RESTORE_QR_STORAGE_KEY);
    if (!raw) return;
    window.sessionStorage.removeItem(RESTORE_QR_STORAGE_KEY);

    try {
      const saved = JSON.parse(raw) as SavedQrItem;
      if (saved.type && saved.payload) {
        setActiveType(saved.type);
        setFormState(hydrateFormFromSavedQr(saved.type, saved.payload));
        if (saved.style) {
          const {
            activeTemplateId: savedTplId,
            workspaceCanvasJson: savedCanvasJson,
            previewDataUrl: _ignoredPreview,
            ...cleanStyle
          } = saved.style;
          void _ignoredPreview;
          setStyleConfig({ ...INITIAL_STYLE_CONFIG, ...cleanStyle });
          if (savedTplId) {
            setActiveTemplateId(savedTplId);
          }
          if (savedCanvasJson) {
            setRestoredCanvasJson(savedCanvasJson);
            setWorkspaceOpen(true);
          }
        }
        if (saved.type === 'promptpay') {
          setIsThaiIp(true);
        }
      }
    } catch {
      // Ignore malformed sessionStorage item
    }
  }, []);

  // Detect whether the visitor's IP is in Thailand (PromptPay appears ONLY for Thai IPs)
  useEffect(() => {
    let cancelled = false;

    const cached = window.sessionStorage.getItem(GEO_CACHE_KEY);
    if (cached === '1' || cached === '0') {
      setIsThaiIp(cached === '1');
      return;
    }

    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { isThaiIp: false }))
      .then((data: { isThaiIp?: boolean }) => {
        if (cancelled) return;
        const thai = Boolean(data.isThaiIp);
        setIsThaiIp(thai);
        window.sessionStorage.setItem(GEO_CACHE_KEY, thai ? '1' : '0');
      })
      .catch(() => {
        if (!cancelled) setIsThaiIp(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Clean up object URL when exportResult changes or unmounts
  useEffect(() => {
    return () => {
      if (exportResult?.blobUrl) {
        URL.revokeObjectURL(exportResult.blobUrl);
      }
    };
  }, [exportResult]);

  useEffect(() => {
    setOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'prank') {
      setQrMode('static');
      setActiveType('prank');
    }
    if (params.get('canvas') === '1') {
      setWorkspaceOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!isPremium && qrMode === 'dynamic') {
      setQrMode('static');
    }
  }, [isPremium, qrMode]);

  // Real-time payload generation debounced at 150ms (zero server calls)
  const rawPayload = useMemo(
    () =>
      buildQrPayload(
        activeType,
        formState,
        origin || 'https://qreating.app',
        locale
      ),
    [activeType, formState, origin, locale]
  );
  const debouncedStaticPayload = useDebounce(rawPayload, 150);

  const activeDynamicShortUrl = useMemo(() => {
    if (!activeDynamicQr) return '';
    return `${origin || 'https://qreating.app'}/r/${activeDynamicQr.slug}`;
  }, [activeDynamicQr, origin]);

  const effectivePayload =
    qrMode === 'dynamic' && isPremium
      ? activeDynamicShortUrl
      : debouncedStaticPayload;

  // Single-Engine Template Preview: whenever ANY unified template is active, render it
  // with the EXACT SAME Fabric.js template engine used by Canvas so both pages match 100%!
  useEffect(() => {
    const matched = findUnifiedTemplate(activeTemplateId);
    if (!matched) {
      setUnifiedPreviewUrl(null);
      return;
    }

    let cancelled = false;
    const targetPayload = effectivePayload.trim() || DEFAULT_QR_FALLBACK_URL;

    void renderUnifiedTemplatePreview(
      matched,
      targetPayload,
      styleConfig,
      locale === 'th'
    ).then((url) => {
      if (!cancelled && url) {
        setUnifiedPreviewUrl(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeTemplateId, effectivePayload, styleConfig, locale]);

  // Real-time WCAG contrast & scannability assessment
  const contrastReport = useMemo(() => {
    const fgColors =
      styleConfig.colorMode === 'gradient'
        ? [styleConfig.gradientStart, styleConfig.gradientEnd]
        : [styleConfig.foregroundColor];
    return evaluateScannability(fgColors, styleConfig.backgroundColor);
  }, [
    styleConfig.colorMode,
    styleConfig.foregroundColor,
    styleConfig.gradientStart,
    styleConfig.gradientEnd,
    styleConfig.backgroundColor,
  ]);

  const handleFormChange = useCallback(
    <K extends QrContentType>(type: K, nextValue: QrFormState[K]) => {
      setFormState((prev) => ({ ...prev, [type]: nextValue }));
    },
    []
  );

  const handleSelectDynamicMode = () => {
    if (!isPremium) {
      setDynamicModalOpen(true);
      return;
    }
    setQrMode('dynamic');
  };

  const handleCreateDynamicQr = async (e: FormEvent) => {
    e.preventDefault();
    if (!isPremium) {
      setDynamicModalOpen(true);
      return;
    }
    setDynError(null);
    setDynCreating(true);
    try {
      const res = await fetch('/api/dynamic-qrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: dynLabel.trim(),
          targetUrl: dynTargetUrl.trim(),
        }),
      });
      const data = (await res.json()) as {
        item?: DynamicQrItem;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setDynError(data.error ?? t('dynamicMode.createError'));
        return;
      }
      setActiveDynamicQr(data.item);
    } catch {
      setDynError(t('dynamicMode.createError'));
    } finally {
      setDynCreating(false);
    }
  };

  const handleCopyShortUrl = async () => {
    if (!activeDynamicShortUrl) return;
    try {
      await navigator.clipboard.writeText(activeDynamicShortUrl);
      setCopiedShortUrl(true);
      window.setTimeout(() => setCopiedShortUrl(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const handleSaveToAccount = async (
    customLabel?: string,
    extraStyle?: Partial<QrStyleConfig>
  ): Promise<boolean> => {
    if (!user) {
      openAuthModal('register');
      return false;
    }

    const payloadToSave = effectivePayload.trim() || DEFAULT_QR_FALLBACK_URL;
    const trimmedCustom =
      typeof customLabel === 'string' ? customLabel.trim() : '';
    const finalLabel =
      trimmedCustom ||
      saveLabel.trim() ||
      `${activeType.toUpperCase()} — ${payloadToSave.slice(0, 36)}`;

    setIsSaving(true);
    try {
      let previewDataUrl = extraStyle?.previewDataUrl ?? null;
      const effectiveTplId =
        extraStyle?.activeTemplateId !== undefined
          ? extraStyle.activeTemplateId
          : activeTemplateId;

      if (!previewDataUrl && effectiveTplId) {
        const matchedTpl = findUnifiedTemplate(effectiveTplId);
        if (matchedTpl) {
          try {
            previewDataUrl = await renderUnifiedTemplatePreview(
              matchedTpl,
              payloadToSave,
              styleConfig,
              locale === 'th'
            );
          } catch {
            // Non-blocking fallback
          }
        }
      }

      const styleToPersist: QrStyleConfig = {
        ...styleConfig,
        activeTemplateId: effectiveTplId ?? null,
        workspaceCanvasJson: extraStyle?.workspaceCanvasJson ?? null,
        previewDataUrl,
      };

      const res = await fetch('/api/qr-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: finalLabel,
          type: activeType,
          payload: payloadToSave,
          style: styleToPersist,
        }),
      });
      if (res.ok) {
        setSaveLabel('');
        setSavedFeedback(true);
        window.setTimeout(() => setSavedFeedback(false), 2500);
        return true;
      }
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (isExporting) return;
    setDownloadMenuOpen(false);
    setActiveExportFormat(format);
    setExportResult(null);
    setDownloadModalOpen(true);
    setIsExporting(true);

    try {
      const exportType = qrMode === 'dynamic' ? 'url' : activeType;
      const exportName =
        qrMode === 'dynamic' && activeDynamicQr
          ? `qreating-dynamic-${activeDynamicQr.slug}`
          : `qreating-qr-${activeType}`;
      const result = await generateExportFile(
        effectivePayload,
        styleConfig,
        format,
        exportName
      );
      setExportResult(result);
      trackEvent({
        eventType: 'qr_download',
        qrType: exportType,
        format,
        isImageQr: Boolean(styleConfig.imageQrDataUrl),
        isMember: Boolean(user),
        locale,
        path: '/',
      });
    } catch (error) {
      console.error('QR export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetStyle = () => {
    setStyleConfig(INITIAL_STYLE_CONFIG);
    setActiveTemplateId(null);
  };

  const handleOpenSaveModal = () => {
    const payloadPreview = effectivePayload.trim() || DEFAULT_QR_FALLBACK_URL;
    setSaveLabel(`${activeType.toUpperCase()} — ${payloadPreview.slice(0, 32)}`);
    setSavedFeedback(false);
    setSaveModalOpen(true);
  };

  const handleConfirmSaveModal = async () => {
    const ok = await handleSaveToAccount(saveLabel);
    if (ok) {
      window.setTimeout(() => setSaveModalOpen(false), 950);
    } else if (!user) {
      setSaveModalOpen(false);
    }
  };

  const handleApplyTemplate = (
    nextStyle: QrStyleConfig,
    templateId: string,
    suggestedType: QrContentType
  ) => {
    setStyleConfig(nextStyle);
    setActiveTemplateId(templateId);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('qreating_canvas_restore_v1');
    }
    if (qrMode === 'static') {
      if (suggestedType === 'promptpay' && !isThaiIp) return;
      setActiveType(suggestedType);
    }
  };

  const exportDisabled =
    isExporting || (qrMode === 'dynamic' && !activeDynamicQr);

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-2.5 sm:px-6 sm:py-6 lg:py-10">
      {/* Minimal Hero Header (Desktop only so Mobile fits Mode + Input + QR + Customize + Ad in 1 screen!) */}
      <div className="mb-6 hidden max-w-3xl lg:mb-8 lg:block">
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
          <span className="text-orange-500">QR</span>eating
        </h1>
        <p className="mt-2 text-base font-medium text-zinc-600 sm:text-lg">
          {t('subheadline')}
        </p>
      </div>

      {/* Responsive Studio Layout:
          - Desktop (lg+): Left Input Form | Sticky Live QR Preview | Canva Right Icon Rail (+ slide-out panel)
          - Mobile (<lg): Compact 1-Screen Studio (Mode+Input -> QR+Download+Customize Bar -> Small AdSense Slot) */}
      <div className="flex flex-col gap-2.5 sm:gap-4 lg:flex-row lg:items-start lg:gap-7">
        {/* 1. Static vs Dynamic Selector + Input Card */}
        <section className="min-w-0 flex-1 rounded-2xl border border-orange-100/90 bg-white p-3 shadow-studio sm:rounded-3xl sm:p-5 lg:p-7">
          <div className="mb-2.5 sm:mb-4 lg:mb-5">
            <StaticDynamicToggle
              mode={qrMode}
              isPremium={isPremium}
              onSelectStatic={() => setQrMode('static')}
              onSelectDynamic={handleSelectDynamicMode}
            />
          </div>

          {qrMode === 'static' ? (
            <>
              <QrTypeTabs
                activeType={activeType}
                onSelectType={setActiveType}
                showPromptPay={isThaiIp}
              />

              <div className="mt-2.5 border-t border-orange-100/70 pt-2.5 sm:mt-4 sm:pt-4 lg:mt-5 lg:pt-5">
                <QrInputForm
                  activeType={activeType}
                  formState={formState}
                  onChange={handleFormChange}
                />
              </div>
            </>
          ) : (
            <div className="border-t border-orange-100/70 pt-4 sm:pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-800">
                    <Crown className="h-3 w-3" />
                    {t('dynamicMode.badge')}
                  </span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Admin
                    </span>
                  )}
                </div>
                <Link
                  href="/dashboard"
                  className="text-xs font-semibold text-orange-600 underline-offset-2 hover:text-orange-700 hover:underline"
                >
                  {t('dynamicMode.manageAll')}
                </Link>
              </div>

              <p className="mt-2 text-xs text-zinc-600 sm:text-sm">
                {t('dynamicMode.description')}
              </p>

              {activeDynamicQr ? (
                <div className="mt-4 space-y-3 rounded-2xl border border-orange-200 bg-orange-50/50 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-orange-600">
                        <Sparkles className="h-3 w-3" />
                        {t('dynamicMode.readyTitle')}
                      </span>
                      <h3 className="mt-0.5 truncate text-base font-bold text-zinc-900">
                        {activeDynamicQr.label}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDynamicQr(null);
                        setDynLabel('');
                        setDynTargetUrl('');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-orange-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t('dynamicMode.createAnother')}
                    </button>
                  </div>

                  <div className="rounded-xl border border-orange-200/80 bg-white px-3 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {t('dynamicMode.shortLinkLabel')}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-semibold text-orange-700">
                        {activeDynamicShortUrl}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={handleCopyShortUrl}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-orange-50"
                        >
                          {copiedShortUrl ? (
                            <Check className="h-3 w-3 text-orange-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedShortUrl
                            ? t('dynamicMode.copied')
                            : t('dynamicMode.copy')}
                        </button>
                        <a
                          href={activeDynamicShortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:bg-orange-50"
                          title="Open"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-zinc-600">
                    <span className="font-semibold text-zinc-800">
                      {t('dynamicMode.destinationLabel')}:
                    </span>{' '}
                    <span className="break-all">
                      {activeDynamicQr.targetUrl}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/dashboard/dynamic/${activeDynamicQr.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      {t('dynamicMode.openDetailDashboard')}
                    </Link>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleCreateDynamicQr}
                  className="mt-4 space-y-3"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                      {t('dynamicMode.nameLabel')}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={dynLabel}
                      onChange={(e) => setDynLabel(e.target.value)}
                      placeholder={t('dynamicMode.namePlaceholder')}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                      {t('dynamicMode.urlLabel')}
                      <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={dynTargetUrl}
                      onChange={(e) => setDynTargetUrl(e.target.value)}
                      placeholder={t('dynamicMode.urlPlaceholder')}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                  {dynError && (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                      {dynError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={dynCreating}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4 text-orange-100" />
                    {dynCreating
                      ? t('dynamicMode.creating')
                      : t('dynamicMode.createButton')}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* 2. Right Cluster (Desktop Sticky): Live QR Preview Card + Canva Right Customization Dock */}
        <div className="flex w-full flex-col lg:sticky lg:top-20 lg:w-auto lg:shrink-0 lg:flex-row lg:items-start lg:gap-3.5">
          {/* Live QR Preview + Single Download Dropdown */}
          <aside className="w-full lg:w-[355px] lg:shrink-0 xl:w-[390px]">
            <div className="rounded-2xl border border-orange-100/90 bg-white p-3 shadow-studio sm:rounded-3xl sm:p-5 lg:p-6">
              {/* Preview Header (Desktop only to save vertical space on mobile) */}
              <div className="mb-4 hidden items-center justify-between lg:flex">
                <span className="text-sm font-bold uppercase tracking-wider text-zinc-600">
                  {t('preview.liveLabel')}
                </span>
                {qrMode === 'dynamic' && isPremium ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                    <Crown className="h-3.5 w-3.5 text-orange-500" />
                    Dynamic QR
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50/80 px-3 py-1 text-xs font-semibold text-orange-700">
                    <ShieldCheck className="h-4 w-4 text-orange-500" />
                    {t('preview.clientSideBadge')}
                  </span>
                )}
              </div>

              {/* Live QR Preview Canvas */}
              <div className="flex justify-center rounded-2xl bg-orange-50/40 px-3 py-2.5 sm:px-5 sm:py-5 lg:py-6">
                {activeTemplateId && unifiedPreviewUrl && (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={unifiedPreviewUrl}
                      alt="Template QR Preview"
                      className="max-h-[260px] w-auto rounded-xl object-contain shadow-sm sm:max-h-[300px] lg:max-h-[340px]"
                    />
                    {!effectivePayload.trim() && (
                      <p className="mt-2 text-center text-[11px] font-medium text-zinc-500">
                        <span className="sm:hidden">
                          {qrMode === 'dynamic'
                            ? t('dynamicMode.emptyPreviewHintMobile')
                            : t('preview.emptyHintMobile')}
                        </span>
                        <span className="hidden sm:inline">
                          {qrMode === 'dynamic'
                            ? t('dynamicMode.emptyPreviewHint')
                            : t('preview.emptyHint')}
                        </span>
                      </p>
                    )}
                  </div>
                )}
                <div className={activeTemplateId && unifiedPreviewUrl ? 'hidden' : 'contents'}>
                  <QrPreviewCanvas
                    ref={previewRef}
                    payload={effectivePayload}
                    style={styleConfig}
                    emptyHint={
                      qrMode === 'dynamic'
                        ? t('dynamicMode.emptyPreviewHint')
                        : t('preview.emptyHint')
                    }
                    emptyHintMobile={
                      qrMode === 'dynamic'
                        ? t('dynamicMode.emptyPreviewHintMobile')
                        : t('preview.emptyHintMobile')
                    }
                    onImageContrastReport={setImageContrastReport}
                  />
                </div>
              </div>

              {/* Mobile Customization 1-Row Icon Bar — directly below QR Code */}
              <CustomizationDock
                variant="mobile"
                activeTab={activeCustomizeTab}
                onSelectTab={setActiveCustomizeTab}
                style={styleConfig}
                onChange={setStyleConfig}
                onReset={handleResetStyle}
                activeTemplateId={activeTemplateId}
                onApplyTemplate={handleApplyTemplate}
                onOpenDesignWorkspace={() => setWorkspaceOpen(true)}
              />

              {/* Live Scannability & Contrast Meter (Desktop visible; compact on mobile) */}
              <div className="mt-4 hidden lg:block">
                <ScannabilityMeter
                  report={
                    styleConfig.imageQrDataUrl && imageContrastReport
                      ? imageContrastReport
                      : contrastReport
                  }
                />
              </div>

              {/* Single Unified Download Button + Dropdown Menu */}
              <div className="mt-2.5 space-y-2.5 lg:mt-5 lg:space-y-3">
                <div className="flex items-center gap-2 lg:block">
                  <div className="relative flex-1" ref={downloadMenuRef}>
                    <button
                      type="button"
                      disabled={exportDisabled}
                      aria-expanded={downloadMenuOpen}
                      aria-haspopup="menu"
                      onClick={() => setDownloadMenuOpen((prev) => !prev)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[52px] lg:rounded-2xl lg:px-5 lg:py-3.5 lg:text-base"
                    >
                      <Download className="h-4 w-4 lg:h-5 lg:w-5" />
                      <span>
                        {isExporting
                          ? t('preview.export.exporting')
                          : t('preview.export.downloadButton')}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform lg:h-5 lg:w-5 ${
                          downloadMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {downloadMenuOpen && (
                      <div
                        role="menu"
                        className="absolute inset-x-0 bottom-full z-50 mb-2 overflow-hidden rounded-2xl border border-orange-100 bg-white p-2 shadow-xl shadow-orange-950/10 lg:bottom-auto lg:top-full lg:mb-0 lg:mt-2"
                      >
                        <p className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                          {t('preview.export.chooseFormat')}
                        </p>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleExport('png')}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-orange-50"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                            <FileImage className="h-5 w-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-zinc-900">
                              {t('preview.export.pngTitle')}
                            </span>
                            <span className="block truncate text-xs text-zinc-500">
                              {t('preview.export.pngDesc')}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleExport('svg')}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-orange-50"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                            <FileCode2 className="h-5 w-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-zinc-900">
                              {t('preview.export.svgTitle')}
                            </span>
                            <span className="block truncate text-xs text-zinc-500">
                              {t('preview.export.svgDesc')}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleExport('pdf')}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-orange-50"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                            <FileText className="h-5 w-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-zinc-900">
                              {t('preview.export.pdfTitle')}
                            </span>
                            <span className="block truncate text-xs text-zinc-500">
                              {t('preview.export.pdfDesc')}
                            </span>
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mobile Compact Bookmark Save Icon Button (opens Save QR Popup!) */}
                  {qrMode === 'static' && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleOpenSaveModal}
                      title={t('saveToAccount')}
                      aria-label={t('saveToAccount')}
                      className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border transition lg:hidden ${
                        savedFeedback
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-orange-100 bg-orange-50/50 text-orange-600 hover:bg-orange-100'
                      }`}
                    >
                      {savedFeedback ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>

                {qrMode === 'static' ? (
                  <div className="hidden border-t border-orange-100/80 pt-3 lg:block">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleOpenSaveModal}
                      className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        savedFeedback
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-orange-200 hover:bg-orange-50/50 hover:text-orange-700'
                      }`}
                    >
                      {savedFeedback ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>{t('savedSuccess')}</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-4 w-4" />
                          <span>{t('saveToAccount')}</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : activeDynamicQr ? (
                  <div className="border-t border-orange-100/80 pt-2.5">
                    <Link
                      href={`/dashboard/dynamic/${activeDynamicQr.id}`}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-800 transition hover:bg-orange-100 lg:min-h-[46px] lg:text-sm"
                    >
                      <BarChart3 className="h-4 w-4" />
                      <span>{t('dynamicMode.openDetailDashboard')}</span>
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          </aside>

          {/* Desktop Canva-style Right Vertical Icon Rail + Slide-out Panel */}
          <CustomizationDock
            variant="desktop"
            activeTab={activeCustomizeTab}
            onSelectTab={setActiveCustomizeTab}
            style={styleConfig}
            onChange={setStyleConfig}
            onReset={handleResetStyle}
            activeTemplateId={activeTemplateId}
            onApplyTemplate={handleApplyTemplate}
            onOpenDesignWorkspace={() => setWorkspaceOpen(true)}
          />
        </div>
      </div>

      {/* Mobile Compact Bottom AdSense Slot (visible right at the bottom of screen 1!) */}
      <div className="mt-2.5 lg:hidden">
        <AdSlot zone="zone-d-play" />
      </div>

      {/* Monetization Zone A: Responsive Banner Below Main Studio (Desktop) */}
      <div className="mt-10 hidden lg:block">
        <AdSlot zone="zone-a-banner" />
      </div>

      {/* Helpful How-To Guide & FAQ (boosts Google SEO & AdSense content quality) */}
      <SeoGuideAndFaq />

      {/* Dynamic QR Premium Upgrade Modal */}
      <DynamicUpgradeModal
        isOpen={dynamicModalOpen}
        onClose={() => setDynamicModalOpen(false)}
      />

      {/* Save QR to Account Popup (same clean popup UX as Canvas!) */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSaveModalOpen(false)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Bookmark className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-extrabold text-zinc-900">
                  {tWs('saveModal.title')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-zinc-500 transition hover:bg-orange-100 hover:text-orange-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleConfirmSaveModal();
              }}
              className="space-y-4 p-5"
            >
              <div>
                <label className="block text-xs font-bold text-zinc-700">
                  {tWs('saveModal.nameLabel')}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  autoFocus
                  value={saveLabel}
                  onChange={(e) => setSaveLabel(e.target.value)}
                  placeholder={tWs('saveModal.namePlaceholder')}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
                />
                {!user && (
                  <p className="mt-2 text-[11px] font-medium text-orange-600">
                    {tWs('saveModal.loginHint')}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-600 transition hover:bg-zinc-50"
                >
                  {tWs('saveModal.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || savedFeedback}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-sm transition ${
                    savedFeedback
                      ? 'bg-emerald-500'
                      : 'bg-orange-500 hover:bg-orange-600 disabled:opacity-60'
                  }`}
                >
                  {savedFeedback ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{tWs('saveModal.saved')}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      <span>
                        {isSaving
                          ? tWs('saveModal.saving')
                          : tWs('saveModal.saveAction')}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Monetization Zone B: Post-Download Modal */}
      <PostDownloadModal
        isOpen={downloadModalOpen}
        format={activeExportFormat}
        qrType={activeType}
        exportResult={exportResult}
        onClose={() => setDownloadModalOpen(false)}
      />

      {/* Full-Viewport Freeform Canva-Style Design Workspace */}
      {workspaceOpen && (
        <DesignWorkspaceModal
          isOpen={workspaceOpen}
          onClose={() => {
            setWorkspaceOpen(false);
            setRestoredCanvasJson(null);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              if (url.searchParams.has('canvas')) {
                url.searchParams.delete('canvas');
                window.history.replaceState({}, '', url.toString());
              }
            }
          }}
          payload={effectivePayload}
          activeType={activeType}
          onSelectType={setActiveType}
          formState={formState}
          onFormChange={handleFormChange}
          showPromptPay={isThaiIp}
          isLoggedIn={Boolean(user)}
          onSaveToAccount={handleSaveToAccount}
          styleConfig={styleConfig}
          onStyleChange={setStyleConfig}
          onResetStyle={handleResetStyle}
          activeTemplateId={activeTemplateId}
          initialCanvasJson={restoredCanvasJson}
          onApplyQrTemplate={handleApplyTemplate}
        />
      )}
    </div>
  );
}
