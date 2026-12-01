'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  Contact,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  ImageUp,
  Landmark,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  ScanLine,
  SwitchCamera,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { AdSlot } from '@/components/monetization/AdSlot';
import { useAuth } from '@/features/auth/AuthContext';
import { trackEvent } from '@/lib/analytics/trackEvent';
import {
  decodeQrFromImageBlob,
  decodeVideoFrame,
} from '../utils/decodeImage';
import {
  parseQrResult,
  type ParsedQrResult,
  type ParsedQrType,
} from '../utils/parseQrResult';

type ScanTab = 'camera' | 'upload';

interface HistoryEntry {
  id: string;
  parsed: ParsedQrResult;
  scannedAt: string;
}

const TYPE_ICONS: Record<ParsedQrType, typeof Globe> = {
  url: Globe,
  wifi: Wifi,
  promptpay: Landmark,
  vcard: Contact,
  email: Mail,
  whatsapp: MessageCircle,
  text: FileText,
};

export function QrScannerStudio() {
  const t = useTranslations('scanner');
  const locale = useLocale();
  const { user } = useAuth();

  const [tab, setTab] = useState<ScanTab>('camera');
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(
    null
  );

  const [result, setResult] = useState<ParsedQrResult | null>(null);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const recordDecodedText = useCallback(
    (rawText: string) => {
      const parsed = parseQrResult(rawText);
      setResult(parsed);
      setResultModalOpen(true);
      setError(null);
      trackEvent({
        eventType: 'qr_scan',
        qrType: parsed.type,
        isMember: Boolean(user),
        locale,
        path: '/scan',
      });
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.parsed.raw !== parsed.raw);
        return [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            parsed,
            scannedAt: new Date().toLocaleTimeString(),
          },
          ...filtered,
        ].slice(0, 10);
      });
    },
    [locale, user]
  );

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      stopCamera();
      setError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setError(t('cameraPermissionError'));
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        setCameraActive(true);

        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        const scanLoop = async () => {
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || !streamRef.current) return;

          try {
            const decoded = await decodeVideoFrame(v, canvas);
            if (decoded && streamRef.current) {
              recordDecodedText(decoded);
              stopCamera();
              return;
            }
          } catch {
            // Keep scanning on transient frame errors
          }

          if (streamRef.current) {
            timerRef.current = window.setTimeout(scanLoop, 120);
          }
        };

        timerRef.current = window.setTimeout(scanLoop, 150);
      } catch {
        stopCamera();
        setError(t('cameraPermissionError'));
      }
    },
    [facingMode, recordDecodedText, stopCamera, t]
  );

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (cameraActive) {
      startCamera(nextMode);
    }
  };

  const handleImageBlob = useCallback(
    async (blob: Blob) => {
      setError(null);
      setTab('upload');
      stopCamera();

      setUploadedPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });

      const decoded = await decodeQrFromImageBlob(blob);
      if (decoded) {
        recordDecodedText(decoded);
      } else {
        setError(t('noQrFound'));
      }
    },
    [recordDecodedText, stopCamera, t]
  );

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageBlob(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleImageBlob(file);
    }
  };

  // Global Ctrl+V clipboard image paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            handleImageBlob(blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImageBlob]);

  // Cleanup camera stream and preview object URL on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const copyText = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleScanAgain = () => {
    setResultModalOpen(false);
    setResult(null);
    setError(null);
    if (tab === 'camera') {
      startCamera(facingMode);
    } else {
      setUploadedPreviewUrl(null);
    }
  };

  const ResultTypeIcon = result ? TYPE_ICONS[result.type] : ScanLine;

  const renderResultContent = (activeResult: ParsedQrResult) => {
    const ActiveIcon = TYPE_ICONS[activeResult.type];
    return (
      <div className="space-y-4">
        {/* Detected Type Badge */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
          <ActiveIcon className="h-3.5 w-3.5" />
          <span>{t(`types.${activeResult.type}`)}</span>
        </div>

        {/* Structured Details by QR Type */}
        {activeResult.type === 'wifi' && activeResult.wifi && (
          <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t('fields.ssid')}</span>
              <span className="font-bold text-zinc-900">
                {activeResult.wifi.ssid || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t('fields.password')}</span>
              <span className="font-mono font-bold text-zinc-900">
                {activeResult.wifi.password || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t('fields.security')}</span>
              <span className="font-semibold text-zinc-700">
                {activeResult.wifi.security}
              </span>
            </div>
          </div>
        )}

        {activeResult.type === 'promptpay' && activeResult.promptpay && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs">
            <p className="font-semibold text-sky-900">{t('fields.amount')}</p>
            <p className="mt-1 text-lg font-extrabold text-sky-950">
              {activeResult.promptpay.amount
                ? `${Number(activeResult.promptpay.amount).toLocaleString()} THB`
                : t('fields.amountOpen')}
            </p>
          </div>
        )}

        {activeResult.type === 'vcard' && activeResult.vcard && (
          <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
            {activeResult.vcard.name && (
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('fields.name')}</span>
                <span className="font-bold text-zinc-900">
                  {activeResult.vcard.name}
                </span>
              </div>
            )}
            {activeResult.vcard.org && (
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('fields.org')}</span>
                <span className="font-semibold text-zinc-800">
                  {activeResult.vcard.org}
                </span>
              </div>
            )}
            {activeResult.vcard.phone && (
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('fields.phone')}</span>
                <span className="font-mono font-semibold text-zinc-900">
                  {activeResult.vcard.phone}
                </span>
              </div>
            )}
            {activeResult.vcard.email && (
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('fields.email')}</span>
                <span className="font-semibold text-zinc-900">
                  {activeResult.vcard.email}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Raw Payload Box */}
        <div>
          <span className="block text-[11px] font-semibold text-zinc-400">
            {t('fields.rawPayload')}
          </span>
          <div className="mt-1 max-h-36 overflow-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs break-all text-zinc-800">
            {activeResult.raw}
          </div>
        </div>

        {/* Smart Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {(activeResult.type === 'url' || activeResult.type === 'whatsapp') &&
            activeResult.url && (
              <a
                href={activeResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
              >
                <ExternalLink className="h-4 w-4" />
                <span>
                  {activeResult.type === 'whatsapp'
                    ? t('openWhatsApp')
                    : t('openLink')}
                </span>
              </a>
            )}

          {activeResult.type === 'wifi' && activeResult.wifi?.password && (
            <button
              type="button"
              onClick={() =>
                copyText(activeResult.wifi!.password, 'wifi-pass')
              }
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
            >
              {copiedKey === 'wifi-pass' ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{t('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>{t('copyPassword')}</span>
                </>
              )}
            </button>
          )}

          {activeResult.type === 'email' && activeResult.email && (
            <a
              href={activeResult.raw}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
            >
              <Mail className="h-4 w-4" />
              <span>{t('sendEmail')}</span>
            </a>
          )}

          {activeResult.type === 'vcard' && activeResult.vcard?.phone && (
            <a
              href={`tel:${activeResult.vcard.phone}`}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
            >
              <Phone className="h-4 w-4" />
              <span>{t('callPhone')}</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => copyText(activeResult.raw, 'raw')}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:border-orange-200 hover:bg-orange-50/40"
          >
            {copiedKey === 'raw' ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">{t('copied')}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{t('copy')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  void ResultTypeIcon;

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8 lg:py-10">
      {/* Hero Header */}
      <div className="mb-5 max-w-3xl sm:mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl lg:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-1.5 text-sm font-medium text-zinc-600 sm:mt-2.5 sm:text-lg">
          {t('subtitle')}
        </p>
      </div>

      {/* 2-Column Split Scanner Studio */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Left Column (60%): Camera or Upload/Paste */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-studio sm:rounded-3xl sm:p-6 lg:col-span-7">
          {/* Mode Tabs */}
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'camera'}
              onClick={() => {
                setError(null);
                setTab('camera');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === 'camera'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Camera className="h-4 w-4" />
              <span>{t('tabCamera')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upload'}
              onClick={() => {
                stopCamera();
                setError(null);
                setTab('upload');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === 'upload'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <ImageUp className="h-4 w-4" />
              <span>{t('tabUpload')}</span>
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'camera' ? (
            <div className="mt-5 space-y-4">
              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 sm:aspect-[4/3]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`h-full w-full object-cover ${
                    cameraActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Corner Viewfinder Overlay */}
                {cameraActive ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative h-52 w-52 sm:h-60 sm:w-60">
                      <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-emerald-400" />
                      <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-emerald-400" />
                      <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-emerald-400" />
                      <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-emerald-400" />
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-zinc-300">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                      <Camera className="h-7 w-7 text-white" />
                    </div>
                    <p className="mt-3 max-w-xs text-xs text-zinc-400">
                      {t('cameraHint')}
                    </p>
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-zinc-900 transition hover:bg-zinc-100"
                    >
                      <Camera className="h-4 w-4" />
                      {t('startCamera')}
                    </button>
                  </div>
                )}
              </div>

              {/* Camera Controls */}
              {cameraActive && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-zinc-500">{t('cameraHint')}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                    >
                      <SwitchCamera className="h-3.5 w-3.5" />
                      {t('switchCamera')}
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      <CameraOff className="h-3.5 w-3.5" />
                      {t('stopCamera')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  isDragging
                    ? 'border-zinc-900 bg-zinc-100/80'
                    : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300'
                }`}
              >
                {uploadedPreviewUrl ? (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadedPreviewUrl}
                      alt="Uploaded QR"
                      className="max-h-52 rounded-xl border border-zinc-200 bg-white object-contain p-2 shadow-sm"
                    />
                    <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800">
                      <ImageUp className="h-3.5 w-3.5" />
                      {t('chooseImage')}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-zinc-700 shadow-sm">
                      <ImageUp className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-zinc-900">
                      {t('uploadTitle')}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-zinc-500">
                      {t('uploadSubtitle')}
                    </p>
                    <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800">
                      <ImageUp className="h-3.5 w-3.5" />
                      {t('chooseImage')}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right Column (40%): Smart Result & History */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-span-5 lg:space-y-6">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('resultTitle')}
              </span>
              {result && (
                <button
                  type="button"
                  onClick={handleScanAgain}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t('scanAgain')}
                </button>
              )}
            </div>

            {!result ? (
              <div className="mt-5 flex flex-col items-center justify-center rounded-2xl bg-zinc-50 px-6 py-12 text-center">
                <ScanLine className="h-9 w-9 text-zinc-300" />
                <p className="mt-3 max-w-xs text-xs leading-relaxed text-zinc-500">
                  {t('emptyResultHint')}
                </p>
              </div>
            ) : (
              <div className="mt-4">{renderResultContent(result)}</div>
            )}
          </div>

          {/* Ad Slot below Scan Result */}
          <AdSlot zone="zone-c-scanner" className="rounded-3xl bg-white p-5 shadow-studio" />

          {/* Recent Scans History */}
          {history.length > 0 && (
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {t('historyTitle')}
                </h2>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" />
                  {t('clearHistory')}
                </button>
              </div>

              <ul className="mt-3 space-y-2">
                {history.map((entry) => {
                  const Icon = TYPE_ICONS[entry.parsed.type];
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setResult(entry.parsed);
                          setResultModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-left transition hover:border-orange-200 hover:bg-orange-50/40"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-zinc-500" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-semibold text-zinc-800">
                            {entry.parsed.raw}
                          </p>
                          <p className="text-[10px] text-zinc-400">
                            {t(`types.${entry.parsed.type}`)} ·{' '}
                            {entry.scannedAt}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Scan Result Popup Modal (opens automatically on scan; result also stays below for later review) */}
      {resultModalOpen && result && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setResultModalOpen(false)}
        >
          <div
            className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Popup Header */}
            <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-orange-500" />
                <h2 className="text-sm font-extrabold text-zinc-900">
                  {t('resultTitle')}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleScanAgain}
                  className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t('scanAgain')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResultModalOpen(false)}
                  aria-label="Close"
                  className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-orange-100/70 hover:text-orange-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Popup Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {renderResultContent(result)}
            </div>

            {/* Compact Ad Space inside Popup */}
            <div className="shrink-0 border-t border-orange-100/80 bg-orange-50/25 px-4 py-2.5">
              <AdSlot zone="zone-d-play" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
