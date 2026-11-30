'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  BarChart3,
  Bookmark,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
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
import { CustomizationAccordions } from './CustomizationAccordions';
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

export function QrStudio() {
  const t = useTranslations('studio');
  const locale = useLocale();
  const { user, isAdmin, isPremium, openAuthModal } = useAuth();

  const [qrMode, setQrMode] = useState<'static' | 'dynamic'>('static');
  const [activeType, setActiveType] = useState<QrContentType>('url');
  const [isThaiIp, setIsThaiIp] = useState(false);
  const [formState, setFormState] = useState<QrFormState>(INITIAL_FORM_STATE);
  const [styleConfig, setStyleConfig] =
    useState<QrStyleConfig>(INITIAL_STYLE_CONFIG);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);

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
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [activeExportFormat, setActiveExportFormat] =
    useState<ExportFormat>('png');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [imageContrastReport, setImageContrastReport] =
    useState<ContrastReport | null>(null);

  const previewRef = useRef<QrPreviewCanvasHandle | null>(null);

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
          setStyleConfig({ ...INITIAL_STYLE_CONFIG, ...saved.style });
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
        origin || 'https://scanme-qr.vercel.app',
        locale
      ),
    [activeType, formState, origin, locale]
  );
  const debouncedStaticPayload = useDebounce(rawPayload, 150);

  const activeDynamicShortUrl = useMemo(() => {
    if (!activeDynamicQr) return '';
    return `${origin || 'https://scanme-qr.vercel.app'}/r/${activeDynamicQr.slug}`;
  }, [activeDynamicQr, origin]);

  const effectivePayload =
    qrMode === 'dynamic' && isPremium
      ? activeDynamicShortUrl
      : debouncedStaticPayload;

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

  const handleSaveToAccount = async () => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    const payloadToSave = effectivePayload.trim() || DEFAULT_QR_FALLBACK_URL;
    const finalLabel =
      saveLabel.trim() ||
      `${activeType.toUpperCase()} — ${payloadToSave.slice(0, 36)}`;

    setIsSaving(true);
    try {
      const res = await fetch('/api/qr-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: finalLabel,
          type: activeType,
          payload: payloadToSave,
          style: styleConfig,
        }),
      });
      if (res.ok) {
        setSaveLabel('');
        setSavedFeedback(true);
        window.setTimeout(() => setSavedFeedback(false), 2500);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (isExporting) return;

    setActiveExportFormat(format);
    setExportResult(null);
    setDownloadModalOpen(true);
    setIsExporting(true);

    try {
      const exportType = qrMode === 'dynamic' ? 'url' : activeType;
      const exportName =
        qrMode === 'dynamic' && activeDynamicQr
          ? `scanme-dynamic-${activeDynamicQr.slug}`
          : `scanme-qr-${activeType}`;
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

  return (
    <div className="mx-auto max-w-7xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-8 lg:py-10">
      {/* Hero Header */}
      <div className="mb-5 max-w-3xl sm:mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl lg:text-5xl">
          {t('headline')}
        </h1>
        <p className="mt-1.5 text-sm font-medium text-zinc-600 sm:mt-2.5 sm:text-lg">
          {t('subheadline')}
        </p>
      </div>

      {/* Responsive Split Studio:
          - Mobile: Input -> Preview & Download -> Customization Accordions (zero long scrolling!)
          - Desktop (lg): 60% Left (Input + Accordions) / 40% Right Sticky Preview */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
        {/* 1. Static vs Dynamic Selector + Input Card */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-studio sm:rounded-3xl sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-1">
          {/* Always-visible Static vs Dynamic (Premium) Toggle */}
          <div className="mb-4 sm:mb-5">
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

              <div className="mt-4 border-t border-zinc-100 pt-4 sm:mt-5 sm:pt-5">
                <QrInputForm
                  activeType={activeType}
                  formState={formState}
                  onChange={handleFormChange}
                />
              </div>
            </>
          ) : (
            <div className="border-t border-zinc-100 pt-4 sm:pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Crown className="h-3 w-3" />
                    {t('dynamicMode.badge')}
                  </span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Admin
                    </span>
                  )}
                </div>
                <Link
                  href="/dashboard"
                  className="text-xs font-semibold text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
                >
                  {t('dynamicMode.manageAll')}
                </Link>
              </div>

              <p className="mt-2 text-xs text-zinc-600 sm:text-sm">
                {t('dynamicMode.description')}
              </p>

              {activeDynamicQr ? (
                <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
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
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t('dynamicMode.createAnother')}
                    </button>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {t('dynamicMode.shortLinkLabel')}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-semibold text-emerald-700">
                        {activeDynamicShortUrl}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={handleCopyShortUrl}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50"
                        >
                          {copiedShortUrl ? (
                            <Check className="h-3 w-3 text-emerald-600" />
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
                          className="rounded-lg border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-50"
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
                    <span className="break-all">{activeDynamicQr.targetUrl}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/dashboard/dynamic/${activeDynamicQr.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      {t('dynamicMode.openDetailDashboard')}
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateDynamicQr} className="mt-4 space-y-3">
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
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                      {t('dynamicMode.urlLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      value={dynTargetUrl}
                      onChange={(e) => setDynTargetUrl(e.target.value)}
                      placeholder={t('dynamicMode.urlPlaceholder')}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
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
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    {dynCreating
                      ? t('dynamicMode.creating')
                      : t('dynamicMode.createButton')}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* 2. Live Preview & Export (sticky & pinned in viewport on desktop) */}
        <aside className="min-w-0 lg:sticky lg:top-20 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto no-scrollbar">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-studio sm:rounded-3xl sm:p-6">
            {/* Preview Header */}
            <div className="mb-4 flex items-center justify-between sm:mb-5">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('preview.liveLabel')}
              </span>
              {qrMode === 'dynamic' && isPremium ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  Dynamic QR
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {t('preview.clientSideBadge')}
                </span>
              )}
            </div>

            {/* Live QR Preview Canvas */}
            <div className="flex justify-center rounded-2xl bg-zinc-50/90 px-3 py-5 sm:px-4 sm:py-6">
              <QrPreviewCanvas
                ref={previewRef}
                payload={effectivePayload}
                style={styleConfig}
                emptyHint={
                  qrMode === 'dynamic'
                    ? t('dynamicMode.emptyPreviewHint')
                    : t('preview.emptyHint')
                }
                onImageContrastReport={setImageContrastReport}
              />
            </div>

            {/* Live Scannability & Contrast Meter (uses real rendered pixels when Image QR is active) */}
            <div className="mt-4 sm:mt-5">
              <ScannabilityMeter
                report={
                  styleConfig.imageQrDataUrl && imageContrastReport
                    ? imageContrastReport
                    : contrastReport
                }
              />
            </div>

            {/* Export & Member Save Actions */}
            <div className="mt-4 space-y-2.5 sm:mt-5">
              <button
                type="button"
                disabled={
                  isExporting || (qrMode === 'dynamic' && !activeDynamicQr)
                }
                onClick={() => handleExport('png')}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                <span>
                  {isExporting
                    ? t('preview.export.exporting')
                    : t('preview.export.downloadPng')}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={
                    isExporting || (qrMode === 'dynamic' && !activeDynamicQr)
                  }
                  onClick={() => handleExport('svg')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {t('preview.export.downloadSvg')}
                </button>
                <button
                  type="button"
                  disabled={
                    isExporting || (qrMode === 'dynamic' && !activeDynamicQr)
                  }
                  onClick={() => handleExport('pdf')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {t('preview.export.downloadPdf')}
                </button>
              </div>

              {qrMode === 'static' ? (
                <div className="space-y-2 border-t border-zinc-100 pt-2.5">
                  {user && (
                    <input
                      type="text"
                      maxLength={60}
                      value={saveLabel}
                      onChange={(e) => setSaveLabel(e.target.value)}
                      placeholder={t('saveLabelPlaceholder')}
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                    />
                  )}
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveToAccount}
                    className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      savedFeedback
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    {savedFeedback ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>{t('savedSuccess')}</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>{t('saveToAccount')}</span>
                      </>
                    )}
                  </button>
                </div>
              ) : activeDynamicQr ? (
                <div className="border-t border-zinc-100 pt-2.5">
                  <Link
                    href={`/dashboard/dynamic/${activeDynamicQr.id}`}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>{t('dynamicMode.openDetailDashboard')}</span>
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </aside>

        {/* 3. Collapsible Customization Accordions */}
        <section className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-2">
          <CustomizationAccordions
            style={styleConfig}
            onChange={(next) => {
              setStyleConfig(next);
            }}
            onReset={() => {
              setStyleConfig(INITIAL_STYLE_CONFIG);
              setActiveTemplateId(null);
            }}
            activeTemplateId={activeTemplateId}
            onApplyTemplate={(nextStyle, templateId, suggestedType) => {
              setStyleConfig(nextStyle);
              setActiveTemplateId(templateId);
              if (qrMode === 'static') {
                if (suggestedType === 'promptpay' && !isThaiIp) return;
                setActiveType(suggestedType);
              }
            }}
          />
        </section>
      </div>

      {/* Monetization Zone A: Responsive Banner Below Main Studio */}
      <div className="mt-10">
        <AdSlot zone="zone-a-banner" />
      </div>

      {/* Helpful How-To Guide & FAQ (boosts Google SEO & AdSense content quality) */}
      <SeoGuideAndFaq />

      {/* Dynamic QR Premium Upgrade Modal (opens when Free/Guest user clicks Dynamic) */}
      <DynamicUpgradeModal
        isOpen={dynamicModalOpen}
        onClose={() => setDynamicModalOpen(false)}
      />

      {/* Monetization Zone B: Post-Download Modal */}
      <PostDownloadModal
        isOpen={downloadModalOpen}
        format={activeExportFormat}
        qrType={activeType}
        exportResult={exportResult}
        onClose={() => setDownloadModalOpen(false)}
      />

      {/* Mobile Floating Bottom Bar: Instant Preview + Quick Download without scrolling */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-3.5 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-[0.99]"
          >
            <Eye className="h-4 w-4 text-emerald-600" />
            <span>{t('preview.mobilePreview')}</span>
          </button>
          <button
            type="button"
            disabled={isExporting || (qrMode === 'dynamic' && !activeDynamicQr)}
            onClick={() => handleExport('png')}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            <span>
              {isExporting
                ? t('preview.export.exporting')
                : t('preview.mobileDownload')}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Live Preview Bottom Sheet */}
      {mobilePreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-2 backdrop-blur-sm sm:items-center sm:p-4 lg:hidden"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobilePreviewOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('preview.liveLabel')}
              </span>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex justify-center rounded-2xl bg-zinc-50 px-3 py-5">
              <QrPreviewCanvas
                payload={effectivePayload}
                style={styleConfig}
                emptyHint={
                  qrMode === 'dynamic'
                    ? t('dynamicMode.emptyPreviewHint')
                    : t('preview.emptyHint')
                }
              />
            </div>

            <div className="mt-4">
              <ScannabilityMeter
                report={
                  styleConfig.imageQrDataUrl && imageContrastReport
                    ? imageContrastReport
                    : contrastReport
                }
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isExporting || (qrMode === 'dynamic' && !activeDynamicQr)}
                onClick={() => {
                  setMobilePreviewOpen(false);
                  handleExport('png');
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
              <button
                type="button"
                disabled={isExporting || (qrMode === 'dynamic' && !activeDynamicQr)}
                onClick={() => {
                  setMobilePreviewOpen(false);
                  handleExport('svg');
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-800 disabled:opacity-50"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                SVG
              </button>
              <button
                type="button"
                disabled={isExporting || (qrMode === 'dynamic' && !activeDynamicQr)}
                onClick={() => {
                  setMobilePreviewOpen(false);
                  handleExport('pdf');
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-800 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
