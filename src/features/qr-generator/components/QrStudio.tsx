'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Bookmark,
  Check,
  Download,
  FileCode2,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { AdSlot } from '@/components/monetization/AdSlot';
import { PostDownloadModal } from '@/components/monetization/PostDownloadModal';
import { FEATURE_FLAGS } from '@/config/features';
import { useAuth } from '@/features/auth/AuthContext';
import type { SavedQrItem } from '@/features/auth/types';
import { DynamicUpgradeModal } from '@/features/dynamic-qr/DynamicUpgradeModal';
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
import { StaticDynamicToggle } from './StaticDynamicToggle';

const GEO_CACHE_KEY = 'pureqr_is_thai_ip';

export function QrStudio() {
  const t = useTranslations('studio');
  const locale = useLocale();
  const { user, openAuthModal } = useAuth();

  const [activeType, setActiveType] = useState<QrContentType>('url');
  const [isThaiIp, setIsThaiIp] = useState(false);
  const [formState, setFormState] = useState<QrFormState>(INITIAL_FORM_STATE);
  const [styleConfig, setStyleConfig] =
    useState<QrStyleConfig>(INITIAL_STYLE_CONFIG);

  const [dynamicModalOpen, setDynamicModalOpen] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [activeExportFormat, setActiveExportFormat] =
    useState<ExportFormat>('png');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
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

  // Real-time payload generation debounced at 150ms (zero server calls)
  const rawPayload = useMemo(
    () => buildQrPayload(activeType, formState),
    [activeType, formState]
  );
  const debouncedPayload = useDebounce(rawPayload, 150);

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

  const handleSaveToAccount = async () => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    const payloadToSave = debouncedPayload.trim() || DEFAULT_QR_FALLBACK_URL;
    setIsSaving(true);
    try {
      const res = await fetch('/api/qr-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: `${activeType.toUpperCase()} — ${payloadToSave.slice(0, 36)}`,
          type: activeType,
          payload: payloadToSave,
          style: styleConfig,
        }),
      });
      if (res.ok) {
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
      const result = await generateExportFile(
        debouncedPayload,
        styleConfig,
        format,
        `scanme-qr-${activeType}`
      );
      setExportResult(result);
      trackEvent({
        eventType: 'qr_download',
        qrType: activeType,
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
    <div className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8 lg:py-10">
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
        {/* 1. QR Type Tabs + Dynamic Input Card */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-studio sm:rounded-3xl sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-1">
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
        </section>

        {/* 2. Live Preview & Export (appears right under Input on mobile; sticky right column on desktop) */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-studio sm:rounded-3xl sm:p-6">
            {/* Preview Header */}
            <div className="mb-4 flex items-center justify-between sm:mb-5">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('preview.liveLabel')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {t('preview.clientSideBadge')}
              </span>
            </div>

            {/* Live QR Preview Canvas */}
            <div className="flex justify-center rounded-2xl bg-zinc-50/90 px-3 py-5 sm:px-4 sm:py-6">
              <QrPreviewCanvas
                ref={previewRef}
                payload={debouncedPayload}
                style={styleConfig}
                emptyHint={t('preview.emptyHint')}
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

            {/* Static vs Dynamic Toggle (hidden while SHOW_DYNAMIC_QR is false) */}
            {FEATURE_FLAGS.SHOW_DYNAMIC_QR && (
              <div className="mt-4">
                <StaticDynamicToggle
                  onClickDynamic={() => setDynamicModalOpen(true)}
                />
              </div>
            )}

            {/* Export & Member Save Actions */}
            <div className="mt-4 space-y-2.5 sm:mt-5">
              <button
                type="button"
                disabled={isExporting}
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
                  disabled={isExporting}
                  onClick={() => handleExport('svg')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {t('preview.export.downloadSvg')}
                </button>
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExport('pdf')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {t('preview.export.downloadPdf')}
                </button>
              </div>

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
          </div>
        </aside>

        {/* 3. Collapsible Customization Accordions */}
        <section className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-2">
          <CustomizationAccordions
            style={styleConfig}
            onChange={setStyleConfig}
            onReset={() => setStyleConfig(INITIAL_STYLE_CONFIG)}
          />
        </section>
      </div>

      {/* Monetization Zone A: Responsive Banner Below Main Studio */}
      <div className="mt-10">
        <AdSlot zone="zone-a-banner" />
      </div>

      {/* Phase 2 Dynamic QR Upgrade Modal (kept ready behind feature flag) */}
      {FEATURE_FLAGS.SHOW_DYNAMIC_QR && (
        <DynamicUpgradeModal
          isOpen={dynamicModalOpen}
          onClose={() => setDynamicModalOpen(false)}
        />
      )}

      {/* Monetization Zone B: Post-Download Modal */}
      <PostDownloadModal
        isOpen={downloadModalOpen}
        format={activeExportFormat}
        qrType={activeType}
        exportResult={exportResult}
        onClose={() => setDownloadModalOpen(false)}
      />
    </div>
  );
}
