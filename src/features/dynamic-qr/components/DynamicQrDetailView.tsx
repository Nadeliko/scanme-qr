'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Globe,
  Loader2,
  Lock,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import type { SavedQrItem } from '@/features/auth/types';
import { DynamicUpgradeModal } from '@/features/dynamic-qr/DynamicUpgradeModal';
import type {
  DynamicQrDetailPayload,
  ScanDeviceType,
} from '@/features/dynamic-qr/types';
import { SavedQrThumbnail } from '@/features/qr-generator/components/SavedQrThumbnail';
import { INITIAL_STYLE_CONFIG } from '@/features/qr-generator/constants';
import type { ExportFormat } from '@/features/qr-generator/types';
import {
  generateExportFile,
  triggerBrowserDownload,
} from '@/features/qr-generator/utils/exportQr';
import { RESTORE_QR_STORAGE_KEY } from '@/features/qr-generator/utils/hydrateForm';
import { Link, useRouter } from '@/i18n/routing';

interface DynamicQrDetailViewProps {
  id: string;
}

export function DynamicQrDetailView({ id }: DynamicQrDetailViewProps) {
  const t = useTranslations('dynamicDetail');
  const router = useRouter();
  const { user, loading: authLoading, isPremium, openAuthModal } = useAuth();

  const [payload, setPayload] = useState<DynamicQrDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<'none' | 'forbidden' | 'notfound' | 'error'>('none');
  const [origin, setOrigin] = useState('');

  // Editable fields
  const [editLabel, setEditLabel] = useState('');
  const [editTargetUrl, setEditTargetUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<ExportFormat | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setErrorCode('none');
    try {
      const res = await fetch(`/api/dynamic-qrs/${encodeURIComponent(id)}`, {
        cache: 'no-store',
      });
      if (res.status === 403) {
        setErrorCode('forbidden');
        setPayload(null);
        return;
      }
      if (res.status === 404) {
        setErrorCode('notfound');
        setPayload(null);
        return;
      }
      if (!res.ok) {
        setErrorCode('error');
        setPayload(null);
        return;
      }
      const data = (await res.json()) as DynamicQrDetailPayload;
      setPayload(data);
      setEditLabel(data.item.label);
      setEditTargetUrl(data.item.targetUrl);
    } catch {
      setErrorCode('error');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (!isPremium) {
      setErrorCode('forbidden');
      setLoading(false);
      return;
    }
    fetchDetail();
  }, [authLoading, user, isPremium, fetchDetail]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!payload) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(
        `/api/dynamic-qrs/${encodeURIComponent(payload.item.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: editLabel.trim(),
            targetUrl: editTargetUrl.trim(),
          }),
        }
      );
      const data = (await res.json()) as {
        item?: DynamicQrDetailPayload['item'];
        error?: string;
      };
      if (!res.ok || !data.item) {
        setSaveError(data.error || t('saveError'));
        return;
      }
      setPayload((prev) => (prev ? { ...prev, item: data.item! } : prev));
      setSaveMessage(t('savedNotice'));
      window.setTimeout(() => setSaveMessage(null), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!payload) return;
    const res = await fetch(
      `/api/dynamic-qrs/${encodeURIComponent(payload.item.id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !payload.item.isActive }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        item?: DynamicQrDetailPayload['item'];
      };
      if (data.item) {
        setPayload((prev) => (prev ? { ...prev, item: data.item! } : prev));
      }
    }
  };

  const handleDelete = async () => {
    if (!payload) return;
    const confirmed = window.confirm(t('confirmDelete'));
    if (!confirmed) return;
    const res = await fetch(
      `/api/dynamic-qrs/${encodeURIComponent(payload.item.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      router.push('/dashboard');
    }
  };

  const handleCopyShortUrl = async (shortUrl: string) => {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = async (format: ExportFormat, shortUrl: string, slug: string) => {
    if (downloadingFormat) return;
    setDownloadingFormat(format);
    try {
      const result = await generateExportFile(
        shortUrl,
        INITIAL_STYLE_CONFIG,
        format,
        `scanme-dynamic-${slug}`
      );
      triggerBrowserDownload(result.blobUrl, result.filename);
      window.setTimeout(() => URL.revokeObjectURL(result.blobUrl), 4000);
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleCustomizeInGenerator = () => {
    if (!payload) return;
    const shortUrl = `${origin || window.location.origin}/r/${payload.item.slug}`;
    const synthetic: SavedQrItem = {
      id: payload.item.id,
      userId: payload.item.userId,
      label: payload.item.label,
      type: 'url',
      payload: shortUrl,
      style: INITIAL_STYLE_CONFIG,
      createdAt: payload.item.createdAt,
    };
    window.sessionStorage.setItem(
      RESTORE_QR_STORAGE_KEY,
      JSON.stringify(synthetic)
    );
    router.push('/');
  };

  const renderDeviceIcon = (device: ScanDeviceType) => {
    if (device === 'mobile') return <Smartphone className="h-4 w-4 text-emerald-600" />;
    if (device === 'tablet') return <Tablet className="h-4 w-4 text-amber-600" />;
    return <Monitor className="h-4 w-4 text-zinc-700" />;
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio">
          <Lock className="mx-auto h-10 w-10 text-zinc-400" />
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            {t('signInTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{t('signInDesc')}</p>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="mt-6 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            {t('signInButton')}
          </button>
        </div>
      </section>
    );
  }

  if (errorCode === 'forbidden') {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-studio">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Crown className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            {t('premiumLockedTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{t('premiumLockedDesc')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              <Crown className="h-4 w-4 text-amber-400" />
              {t('upgradeButton')}
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('backToLibrary')}
            </Link>
          </div>
        </div>
        <DynamicUpgradeModal
          isOpen={upgradeOpen}
          onClose={() => setUpgradeOpen(false)}
        />
      </section>
    );
  }

  if (errorCode !== 'none' || !payload) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio">
          <h1 className="text-xl font-bold text-zinc-900">
            {t('notFoundTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{t('notFoundDesc')}</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('backToLibrary')}
          </Link>
        </div>
      </section>
    );
  }

  const { item, stats, recentScans } = payload;
  const shortUrl = `${origin || 'https://qreating.app'}/r/${item.slug}`;
  const maxDaily = Math.max(1, ...stats.dailyScans.map((d) => d.count));

  return (
    <section className="mx-auto w-full max-w-6xl overflow-x-hidden px-3.5 py-6 sm:px-6 sm:py-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 transition hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('backToLibrary')}
        </Link>

        <button
          type="button"
          onClick={fetchDetail}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t('refresh')}
        </button>
      </div>

      {/* Header */}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              <Crown className="h-3 w-3" />
              Dynamic QR
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                item.isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-zinc-200 text-zinc-700'
              }`}
            >
              {item.isActive ? t('statusActive') : t('statusPaused')}
            </span>
          </div>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {item.label}
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            {t('createdLabel', {
              date: new Date(item.createdAt).toLocaleString(),
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleActive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            {item.isActive ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                {t('pause')}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {t('resume')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('delete')}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {t('kpiTotalScans')}
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-zinc-900 sm:text-3xl">
            {item.scanCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {t('kpiLast7Days')}
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 sm:text-3xl">
            {stats.scansLast7Days.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {t('kpiLastScanned')}
          </span>
          <p className="mt-2 truncate text-xs font-bold text-zinc-800 sm:text-sm">
            {item.lastScannedAt
              ? new Date(item.lastScannedAt).toLocaleString()
              : t('neverScanned')}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {t('kpiShortSlug')}
          </span>
          <p className="mt-2 truncate font-mono text-xs font-bold text-emerald-700 sm:text-sm">
            /r/{item.slug}
          </p>
        </div>
      </div>

      {/* Main Management + QR Preview Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Short Link + Editable Destination */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6">
            <h2 className="text-sm font-bold text-zinc-900">
              {t('shortLinkTitle')}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">{t('shortLinkDesc')}</p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
              <span className="break-all font-mono text-xs font-bold text-emerald-800 sm:text-sm">
                {shortUrl}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopyShortUrl(shortUrl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? t('copied') : t('copy')}
                </button>
                <a
                  href={shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t('testScan')}
                </a>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6"
          >
            <h2 className="text-sm font-bold text-zinc-900">
              {t('editDestinationTitle')}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {t('editDestinationDesc')}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  {t('nameLabel')}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  {t('destinationLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={editTargetUrl}
                  onChange={(e) => setEditTargetUrl(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 font-mono text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none sm:text-sm"
                />
              </div>

              {saveError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {saveError}
                </p>
              )}

              {saveMessage && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  {saveMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {t('saveChanges')}
              </button>
            </div>
          </form>
        </div>

        {/* Right: QR Preview + Export */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-5">
          <h2 className="text-sm font-bold text-zinc-900">
            {t('qrPreviewTitle')}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">{t('qrPreviewDesc')}</p>

          <div className="mt-4 flex justify-center rounded-2xl bg-zinc-50 p-5">
            <SavedQrThumbnail payload={shortUrl} size={184} />
          </div>

          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={Boolean(downloadingFormat)}
                onClick={() => handleDownload('png', shortUrl, item.slug)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-zinc-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
              <button
                type="button"
                disabled={Boolean(downloadingFormat)}
                onClick={() => handleDownload('svg', shortUrl, item.slug)}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                SVG
              </button>
              <button
                type="button"
                disabled={Boolean(downloadingFormat)}
                onClick={() => handleDownload('pdf', shortUrl, item.slug)}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>

            <button
              type="button"
              onClick={handleCustomizeInGenerator}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100"
            >
              <span>{t('customizeInGenerator')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* 7-Day Scans Bar Chart */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-zinc-900">
                {t('chart7DaysTitle')}
              </h2>
            </div>
            <span className="text-xs font-semibold text-zinc-500">
              {t('scansUnit', { count: stats.scansLast7Days })}
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3">
            {stats.dailyScans.map((day) => {
              const heightPct =
                day.count > 0 ? Math.max(10, Math.round((day.count / maxDaily) * 100)) : 4;
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="font-mono text-[11px] font-bold text-zinc-700">
                    {day.count}
                  </span>
                  <div className="flex h-32 w-full items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        day.count > 0 ? 'bg-emerald-500' : 'bg-zinc-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.date}: ${day.count}`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-zinc-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Device Breakdown */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-5">
          <h2 className="text-sm font-bold text-zinc-900">
            {t('deviceBreakdownTitle')}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {t('deviceBreakdownDesc')}
          </p>

          <div className="mt-5 space-y-4">
            {stats.deviceBreakdown.map((row) => (
              <div key={row.device}>
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-700">
                  <span className="inline-flex items-center gap-2 capitalize">
                    {renderDeviceIcon(row.device)}
                    {t(`device.${row.device}`)}
                  </span>
                  <span className="font-mono text-zinc-600">
                    {row.count} ({row.percentage}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-zinc-900 transition-all"
                    style={{ width: `${row.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Scans Table */}
      <div className="mt-6 rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-bold text-zinc-900">
              {t('recentScansTitle')}
            </h2>
          </div>
          <span className="text-xs text-zinc-500">
            {t('recentScansCount', { count: recentScans.length })}
          </span>
        </div>

        {recentScans.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-4 py-8 text-center">
            <p className="text-sm font-semibold text-zinc-700">
              {t('noScansTitle')}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{t('noScansDesc')}</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-2.5 pr-4">{t('colTime')}</th>
                  <th className="pb-2.5 pr-4">{t('colDevice')}</th>
                  <th className="pb-2.5 pr-4">{t('colBrowser')}</th>
                  <th className="pb-2.5">{t('colCountry')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recentScans.map((scan) => (
                  <tr key={scan.id} className="text-zinc-700">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-600">
                      {new Date(scan.scannedAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {renderDeviceIcon(scan.deviceType)}
                        {t(`device.${scan.deviceType}`)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-medium">{scan.browser}</td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1 text-zinc-600">
                        <Globe className="h-3 w-3 text-zinc-400" />
                        {scan.country ?? '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
