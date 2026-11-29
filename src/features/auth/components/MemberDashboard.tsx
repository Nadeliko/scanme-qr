'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Lock,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { RESTORE_QR_STORAGE_KEY } from '@/features/qr-generator/utils/hydrateForm';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '../AuthContext';
import type { SavedQrItem } from '../types';

type DashboardTab = 'static' | 'dynamic';

export function MemberDashboard() {
  const t = useTranslations('dashboard');
  const tTabs = useTranslations('studio.tabs');
  const router = useRouter();
  const { user, loading, openAuthModal } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('static');
  const [items, setItems] = useState<SavedQrItem[]>([]);
  const [fetching, setFetching] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }

    let cancelled = false;
    setFetching(true);

    fetch('/api/qr-history', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: SavedQrItem[] }) => {
        if (!cancelled) {
          setItems(data.items ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const staticItems = useMemo(
    () => items.filter((item) => (item.mode ?? 'static') === 'static'),
    [items]
  );

  const dynamicItems = useMemo(
    () => items.filter((item) => item.mode === 'dynamic'),
    [items]
  );

  const visibleItems = activeTab === 'static' ? staticItems : dynamicItems;

  const handleOpenInGenerator = (item: SavedQrItem) => {
    window.sessionStorage.setItem(RESTORE_QR_STORAGE_KEY, JSON.stringify(item));
    router.push('/');
  };

  const handleCopy = async (item: SavedQrItem) => {
    await navigator.clipboard.writeText(item.payload);
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/qr-history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-24">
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
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {user.name} ({user.email}) · {t('memberSince', { date: memberDate })}
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          {t('createNew')}
        </Link>
      </div>

      {/* Static vs Dynamic Tabs */}
      <div
        role="tablist"
        aria-label="Saved QR Mode"
        className="mt-6 inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'static'}
          onClick={() => setActiveTab('static')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'static'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Lock className="h-3.5 w-3.5 text-emerald-600" />
          <span>{t('tabStatic')}</span>
          <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
            {staticItems.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dynamic'}
          onClick={() => setActiveTab('dynamic')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'dynamic'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>{t('tabDynamic')}</span>
          <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
            {dynamicItems.length}
          </span>
        </button>
      </div>

      {fetching ? (
        <div className="mt-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <QrCode className="mx-auto h-10 w-10 text-zinc-300" />
          <h2 className="mt-3 text-base font-bold text-zinc-900">
            {activeTab === 'static' ? t('emptyTitle') : t('emptyDynamicTitle')}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {activeTab === 'static' ? t('emptyDesc') : t('emptyDynamicDesc')}
          </p>
          {activeTab === 'static' && (
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              {t('createNew')}
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-zinc-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-zinc-700">
                    {tTabs(item.type)}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {t('createdAt', {
                      date: new Date(item.createdAt).toLocaleDateString(),
                    })}
                  </span>
                </div>

                <h3 className="mt-3 truncate text-sm font-bold text-zinc-900">
                  {item.label}
                </h3>
                <p className="mt-1 break-all font-mono text-xs text-zinc-500 line-clamp-2">
                  {item.payload}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-zinc-100 pt-3.5">
                <button
                  type="button"
                  onClick={() => handleOpenInGenerator(item)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  <span>{t('openInGenerator')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 transition hover:text-zinc-900"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">{t('copied')}</span>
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
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 transition hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('delete')}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
