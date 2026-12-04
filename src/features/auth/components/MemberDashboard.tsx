'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowUpRight,
  BarChart2,
  BarChart3,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileCode2,
  Loader2,
  Lock,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { DynamicUpgradeModal } from '@/features/dynamic-qr/DynamicUpgradeModal';
import type { DynamicQrItem } from '@/features/dynamic-qr/types';
import { SavedQrThumbnail } from '@/features/qr-generator/components/SavedQrThumbnail';
import { INITIAL_STYLE_CONFIG } from '@/features/qr-generator/constants';
import {
  generateExportFile,
  triggerBrowserDownload,
} from '@/features/qr-generator/utils/exportQr';
import { RESTORE_QR_STORAGE_KEY } from '@/features/qr-generator/utils/hydrateForm';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '../AuthContext';
import type { SavedQrItem } from '../types';

type DashboardTab = 'static' | 'dynamic';

export function MemberDashboard() {
  const t = useTranslations('dashboard');
  const tTabs = useTranslations('studio.tabs');
  const router = useRouter();
  const { user, loading, isAdmin, isPremium, openAuthModal } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('static');
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [staticItems, setStaticItems] = useState<SavedQrItem[]>([]);
  const [dynamicItems, setDynamicItems] = useState<DynamicQrItem[]>([]);
  const [fetching, setFetching] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState('');

  // Dynamic QR create form state
  const [newLabel, setNewLabel] = useState('');
  const [newTargetUrl, setNewTargetUrl] = useState('');
  const [creatingDynamic, setCreatingDynamic] = useState(false);
  const [dynamicError, setDynamicError] = useState<string | null>(null);

  // Dynamic QR inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editTargetUrl, setEditTargetUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!user) {
      setStaticItems([]);
      setDynamicItems([]);
      return;
    }

    let cancelled = false;
    setFetching(true);

    Promise.all([
      fetch('/api/qr-history', { cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : { items: [] }
      ),
      fetch('/api/dynamic-qrs', { cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : { items: [] }
      ),
    ])
      .then(
        ([staticRes, dynamicRes]: [
          { items?: SavedQrItem[] },
          { items?: DynamicQrItem[] },
        ]) => {
          if (!cancelled) {
            setStaticItems(staticRes.items ?? []);
            setDynamicItems(dynamicRes.items ?? []);
          }
        }
      )
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleOpenStaticInGenerator = (item: SavedQrItem) => {
    window.sessionStorage.setItem(RESTORE_QR_STORAGE_KEY, JSON.stringify(item));
    router.push('/');
  };

  const handleOpenDynamicInGenerator = (item: DynamicQrItem) => {
    const shortUrl = `${origin || window.location.origin}/r/${item.slug}`;
    const synthetic: SavedQrItem = {
      id: item.id,
      userId: item.userId,
      label: item.label,
      type: 'url',
      payload: shortUrl,
      style: INITIAL_STYLE_CONFIG,
      createdAt: item.createdAt,
    };
    window.sessionStorage.setItem(
      RESTORE_QR_STORAGE_KEY,
      JSON.stringify(synthetic)
    );
    router.push('/');
  };

  const handleCopy = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleQuickDownload = async (
    payload: string,
    style: SavedQrItem['style'] | undefined,
    format: 'png' | 'svg',
    filenameBase: string,
    key: string
  ) => {
    if (downloadingKey) return;
    setDownloadingKey(key);
    try {
      const merged = { ...INITIAL_STYLE_CONFIG, ...(style ?? {}) };
      const res = await generateExportFile(
        payload,
        merged,
        format,
        filenameBase
      );
      triggerBrowserDownload(res.blobUrl, res.filename);
      window.setTimeout(() => URL.revokeObjectURL(res.blobUrl), 4000);
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDeleteStatic = async (id: string) => {
    const res = await fetch(`/api/qr-history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setStaticItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleCreateDynamic = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDynamicError(null);
    setCreatingDynamic(true);
    try {
      const res = await fetch('/api/dynamic-qrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: newLabel.trim(),
          targetUrl: newTargetUrl.trim(),
        }),
      });
      const data = (await res.json()) as {
        item?: DynamicQrItem;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setDynamicError(data.error || t('dynamic.createError'));
        return;
      }
      setDynamicItems((prev) => [data.item!, ...prev]);
      setNewLabel('');
      setNewTargetUrl('');
    } finally {
      setCreatingDynamic(false);
    }
  };

  const startEditDynamic = (item: DynamicQrItem) => {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditTargetUrl(item.targetUrl);
    setDynamicError(null);
  };

  const handleSaveEditDynamic = async (id: string) => {
    setSavingEdit(true);
    setDynamicError(null);
    try {
      const res = await fetch(`/api/dynamic-qrs/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: editLabel.trim(),
          targetUrl: editTargetUrl.trim(),
        }),
      });
      const data = (await res.json()) as {
        item?: DynamicQrItem;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setDynamicError(data.error || t('dynamic.updateError'));
        return;
      }
      setDynamicItems((prev) =>
        prev.map((item) => (item.id === id ? data.item! : item))
      );
      setEditingId(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActiveDynamic = async (item: DynamicQrItem) => {
    const res = await fetch(`/api/dynamic-qrs/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      const data = (await res.json()) as { item?: DynamicQrItem };
      if (data.item) {
        setDynamicItems((prev) =>
          prev.map((d) => (d.id === item.id ? data.item! : d))
        );
      }
    }
  };

  const handleDeleteDynamic = async (id: string) => {
    const res = await fetch(`/api/dynamic-qrs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setDynamicItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (loading) {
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900">
            <UserCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            {t('signInPromptTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{t('signInPromptDesc')}</p>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="mt-6 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            {t('signInButton')}
          </button>
        </div>
      </section>
    );
  }

  const memberDate = new Date(user.createdAt).toLocaleDateString();

  return (
    <section className="mx-auto w-full max-w-6xl overflow-x-hidden px-3.5 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {t('title')}
          </h1>
          <p className="mt-1 break-words text-xs text-zinc-600 sm:text-sm">
            {user.name} ({user.email}) · {t('memberSince', { date: memberDate })}
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {t('createNew')}
        </Link>
      </div>

      {/* Static vs Dynamic Tabs */}
      <div
        role="tablist"
        aria-label="Saved QR Mode"
        className="mt-5 grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 sm:mt-6 sm:inline-flex sm:w-auto sm:items-center"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'static'}
          onClick={() => setActiveTab('static')}
          className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:px-4 ${
            activeTab === 'static'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">{t('tabStatic')}</span>
          <span className="shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
            {staticItems.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dynamic'}
          onClick={() => setActiveTab('dynamic')}
          className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:px-4 ${
            activeTab === 'dynamic'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          {isPremium ? (
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          ) : (
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          )}
          <span className="truncate">{t('tabDynamic')}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
            <Crown className="h-2.5 w-2.5" />
            {isPremium ? dynamicItems.length : 'PRO'}
          </span>
        </button>
      </div>

      {fetching ? (
        <div className="mt-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : activeTab === 'static' ? (
        staticItems.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center">
            <QrCode className="mx-auto h-10 w-10 text-zinc-300" />
            <h2 className="mt-3 text-base font-bold text-zinc-900">
              {t('emptyTitle')}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">{t('emptyDesc')}</p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              {t('createNew')}
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-3.5 sm:mt-6 sm:gap-4 md:grid-cols-2">
            {staticItems.map((item) => (
              <article
                key={item.id}
                className="flex min-w-0 flex-col justify-between gap-3.5 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-sm transition hover:border-zinc-300 sm:gap-4 sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                  <SavedQrThumbnail
                    payload={item.payload}
                    style={item.style}
                    size={72}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                        {tTabs(item.type)}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {t('createdAt', {
                          date: new Date(item.createdAt).toLocaleDateString(),
                        })}
                      </span>
                    </div>

                    <h3 className="mt-1.5 truncate text-sm font-bold text-zinc-900">
                      {item.label}
                    </h3>
                    <p className="mt-1 break-all font-mono text-xs text-zinc-500 line-clamp-2">
                      {item.payload}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-zinc-100 pt-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => handleOpenStaticInGenerator(item)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:col-span-1 sm:py-2"
                    >
                      <span className="truncate">{t('openInGenerator')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </button>

                    <button
                      type="button"
                      disabled={downloadingKey === `static-png-${item.id}`}
                      onClick={() =>
                        handleQuickDownload(
                          item.payload,
                          item.style,
                          'png',
                          `qreating-${item.type}`,
                          `static-png-${item.id}`
                        )
                      }
                      className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>PNG</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingKey === `static-svg-${item.id}`}
                      onClick={() =>
                        handleQuickDownload(
                          item.payload,
                          item.style,
                          'svg',
                          `qreating-${item.type}`,
                          `static-svg-${item.id}`
                        )
                      }
                      className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                      <span>SVG</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.payload, `s-${item.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      {copiedKey === `s-${item.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">
                            {t('copied')}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t('copyPayload')}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteStatic(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-100 bg-red-50/70 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : !isPremium ? (
        /* PREMIUM LOCKED STATE FOR FREE USERS */
        <div className="mt-6 rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-studio sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Crown className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-zinc-900 sm:text-xl">
            {t('dynamic.premiumLockedTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
            {t('dynamic.premiumLockedDesc')}
          </p>
          <button
            type="button"
            onClick={() => setUpgradeModalOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            <Crown className="h-4 w-4 text-amber-400" />
            {t('dynamic.upgradeButton')}
          </button>
        </div>
      ) : (
        /* DYNAMIC QR TAB (Premium / Admin: Editable Redirect + Detail Analytics Dashboard) */
        <div className="mt-6 space-y-6">
          {/* Create New Dynamic QR Form */}
          <form
            onSubmit={handleCreateDynamic}
            className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-zinc-900">
                  {t('dynamic.createTitle')}
                </h2>
              </div>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Crown className="h-3 w-3 text-amber-400" />
                  Admin Premium
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {t('dynamic.createSubtitle')}
            </p>

            {dynamicError && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {dynamicError}
              </p>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                maxLength={60}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder={t('dynamic.namePlaceholder')}
                className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:col-span-4"
              />
              <input
                type="text"
                required
                value={newTargetUrl}
                onChange={(e) => setNewTargetUrl(e.target.value)}
                placeholder={t('dynamic.urlPlaceholder')}
                className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:col-span-5"
              />
              <button
                type="submit"
                disabled={creatingDynamic}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60 sm:col-span-3"
              >
                {creatingDynamic ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{t('dynamic.createButton')}</span>
              </button>
            </div>
          </form>

          {/* Dynamic QR List */}
          {dynamicItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center">
              <Sparkles className="mx-auto h-10 w-10 text-zinc-300" />
              <h2 className="mt-3 text-base font-bold text-zinc-900">
                {t('emptyDynamicTitle')}
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {t('emptyDynamicDesc')}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {dynamicItems.map((item) => {
                const shortUrl = `${origin}/r/${item.slug}`;
                const isEditing = editingId === item.id;

                return (
                  <article
                    key={item.id}
                    className="flex min-w-0 flex-col justify-between gap-3.5 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-sm sm:gap-4 sm:p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                      <SavedQrThumbnail payload={shortUrl} size={72} />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              item.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-zinc-200 text-zinc-600'
                            }`}
                          >
                            {item.isActive
                              ? t('dynamic.statusActive')
                              : t('dynamic.statusPaused')}
                          </span>
                          <Link
                            href={`/dashboard/dynamic/${item.id}`}
                            className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-800 transition hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <BarChart2 className="h-3 w-3 text-emerald-600" />
                            {t('dynamic.scansCount', { count: item.scanCount })}
                          </Link>
                        </div>

                        {isEditing ? (
                          <div className="mt-2.5 space-y-2">
                            <input
                              type="text"
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 focus:border-zinc-900 focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editTargetUrl}
                              onChange={(e) => setEditTargetUrl(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveEditDynamic(item.id)}
                                className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                              >
                                {t('dynamic.saveChanges')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                              >
                                <X className="h-3 w-3" />
                                {t('dynamic.cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <Link
                              href={`/dashboard/dynamic/${item.id}`}
                              className="mt-2 block truncate text-sm font-bold text-zinc-900 transition hover:text-emerald-700 hover:underline"
                            >
                              {item.label}
                            </Link>
                            <p className="mt-1 truncate font-mono text-[11px] font-semibold text-emerald-700">
                              /r/{item.slug}
                            </p>
                            <a
                              href={item.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs text-zinc-500 hover:text-zinc-900 hover:underline"
                            >
                              <span className="truncate">{item.targetUrl}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-zinc-100 pt-3.5">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Link
                          href={`/dashboard/dynamic/${item.id}`}
                          className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:col-span-2"
                        >
                          <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
                          <span>{t('dynamic.viewDetails')}</span>
                        </Link>

                        <button
                          type="button"
                          disabled={downloadingKey === `dyn-png-${item.id}`}
                          onClick={() =>
                            handleQuickDownload(
                              shortUrl,
                              INITIAL_STYLE_CONFIG,
                              'png',
                              `qreating-dynamic-${item.slug}`,
                              `dyn-png-${item.id}`
                            )
                          }
                          className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>PNG</span>
                        </button>

                        <button
                          type="button"
                          disabled={downloadingKey === `dyn-svg-${item.id}`}
                          onClick={() =>
                            handleQuickDownload(
                              shortUrl,
                              INITIAL_STYLE_CONFIG,
                              'svg',
                              `qreating-dynamic-${item.slug}`,
                              `dyn-svg-${item.id}`
                            )
                          }
                          className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
                        >
                          <FileCode2 className="h-3.5 w-3.5" />
                          <span>SVG</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDynamicInGenerator(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                            <span>{t('dynamic.customizeQr')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditDynamic(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" />
                            <span>{t('dynamic.editUrl')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleActiveDynamic(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            {item.isActive ? (
                              <>
                                <Pause className="h-3.5 w-3.5 shrink-0" />
                                <span>{t('dynamic.pause')}</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5 shrink-0" />
                                <span>{t('dynamic.resume')}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopy(shortUrl, `d-${item.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            {copiedKey === `d-${item.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="text-emerald-700">
                                  {t('copied')}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 shrink-0" />
                                <span>{t('dynamic.copyShortLink')}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteDynamic(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-100 bg-red-50/70 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{t('delete')}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <DynamicUpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
      />
    </section>
  );
}
