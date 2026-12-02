'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Crown,
  Database,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Gamepad2,
  Globe,
  Link2,
  Loader2,
  RefreshCw,
  ScanLine,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import type { QrContentType } from '@/features/qr-generator/types';
import { AdminSupportPanel } from '@/features/support/components/AdminSupportPanel';
import { Link } from '@/i18n/routing';
import type { AdminOverviewPayload } from '../types';

type AdminTab = 'overview' | 'support' | 'dynamic' | 'prank' | 'members' | 'qrs';

export function AdminDashboard() {
  const t = useTranslations('admin');
  const tTabs = useTranslations('studio.tabs');
  const tPrankGames = useTranslations('prank.gameNames');
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'forbidden'>(
    'loading'
  );
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [openSupportCount, setOpenSupportCount] = useState<number | null>(null);

  const [memberQuery, setMemberQuery] = useState('');
  const [qrQuery, setQrQuery] = useState('');
  const [dynamicQuery, setDynamicQuery] = useState('');
  const [qrTypeFilter, setQrTypeFilter] = useState<QrContentType | 'all'>('all');

  const fetchOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setStatus('loading');

    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        setData(null);
        setStatus('forbidden');
        return;
      }
      if (!res.ok) {
        setStatus('forbidden');
        return;
      }
      const json = (await res.json()) as AdminOverviewPayload;
      setData(json);
      setStatus('ready');
    } catch {
      setStatus('forbidden');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setStatus('forbidden');
      setData(null);
      return;
    }
    fetchOverview();
  }, [authLoading, user, fetchOverview]);

  const filteredMembers = useMemo(() => {
    if (!data) return [];
    const q = memberQuery.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [data, memberQuery]);

  const filteredQrs = useMemo(() => {
    if (!data) return [];
    const q = qrQuery.trim().toLowerCase();
    return data.recentQrs.filter((item) => {
      if (qrTypeFilter !== 'all' && item.type !== qrTypeFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.payload.toLowerCase().includes(q) ||
        item.ownerEmail.toLowerCase().includes(q)
      );
    });
  }, [data, qrQuery, qrTypeFilter]);

  const filteredDynamicQrs = useMemo(() => {
    if (!data) return [];
    const q = dynamicQuery.trim().toLowerCase();
    if (!q) return data.dynamicQrs;
    return data.dynamicQrs.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.targetUrl.toLowerCase().includes(q) ||
        item.ownerEmail.toLowerCase().includes(q)
    );
  }, [data, dynamicQuery]);

  const handleDeleteQr = async (id: string) => {
    const res = await fetch(`/api/admin/saved-qrs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setData((prev) =>
        prev
          ? {
            ...prev,
            recentQrs: prev.recentQrs.filter((q) => q.id !== id),
            summary: {
              ...prev.summary,
              totalSavedQrs: Math.max(0, prev.summary.totalSavedQrs - 1),
            },
          }
          : prev
      );
    }
  };

  if (authLoading || status === 'loading') {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (status === 'forbidden' || !data) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            {t('unauthorizedTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{t('unauthorizedDesc')}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                {t('signInButton')}
              </button>
            )}
            <Link
              href="/"
              className="rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              {t('backHome')}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const maxDailyMetric = Math.max(
    1,
    ...data.dailyActivity.flatMap((d) => [d.views, d.downloads])
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('badge')}
          </span>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-zinc-900">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{t('subtitle')}</p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => fetchOverview(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          <span>{t('refresh')}</span>
        </button>
      </div>

      {/* Optional Notice if analytics_events table is not yet created in Supabase */}
      {data.system.supabaseConnected &&
        data.system.serviceRoleConfigured &&
        data.system.analyticsStorage === 'local' && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <p className="font-bold">{t('analyticsTableNoticeTitle')}</p>
              <p className="mt-0.5 text-sky-800">
                {t('analyticsTableNoticeDesc')}
              </p>
            </div>
          </div>
        )}

      {data.system.supabaseConnected && !data.system.serviceRoleConfigured && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">{t('serviceRoleNoticeTitle')}</p>
            <p className="mt-0.5 text-amber-800">
              {t('serviceRoleNoticeDesc')}
            </p>
          </div>
        </div>
      )}

      {/* 4 Primary KPI Cards (Traffic + Free Downloads + Scans + Members) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={Eye}
          label={t('kpi.pageViews')}
          value={data.summary.totalPageViews.toLocaleString()}
          sublabel={t('kpi.pageViewsSub')}
          accent="bg-sky-50 text-sky-700"
        />
        <KpiCard
          icon={Download}
          label={t('kpi.totalDownloads')}
          value={data.summary.totalDownloads.toLocaleString()}
          sublabel={t('kpi.downloadsSplit', {
            guest: data.summary.guestDownloads,
            member: data.summary.memberDownloads,
          })}
          accent="bg-emerald-50 text-emerald-700"
        />
        <KpiCard
          icon={ScanLine}
          label={t('kpi.totalScans')}
          value={data.summary.totalScans.toLocaleString()}
          sublabel={t('kpi.imageQrCount', {
            count: data.summary.imageQrDownloads,
          })}
          accent="bg-violet-50 text-violet-700"
        />
        <KpiCard
          icon={Users}
          label={t('kpi.totalUsers')}
          value={data.summary.totalUsers.toLocaleString()}
          sublabel={t('kpi.savedQrsCount', {
            count: data.summary.totalSavedQrs,
          })}
          accent="bg-amber-50 text-amber-700"
        />
      </div>

      {/* Section Tabs */}
      <div
        role="tablist"
        className="mt-7 inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1"
      >
        {(
          [
            { id: 'overview', label: t('tabs.overview'), count: null },
            {
              id: 'support',
              label: t('tabs.support'),
              count: openSupportCount,
            },
            {
              id: 'dynamic',
              label: t('tabs.dynamic'),
              count: data.dynamicQrs.length,
            },
            {
              id: 'prank',
              label: t('tabs.prank'),
              count: data.prankStats.totalPlays,
            },
            {
              id: 'members',
              label: t('tabs.members'),
              count: data.users.length,
            },
            {
              id: 'qrs',
              label: t('tabs.qrs'),
              count: data.recentQrs.length,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${activeTab === tab.id
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900'
              }`}
          >
            <span>{tab.label}</span>
            {tab.count !== null && (
              <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview (Traffic & Download Charts + Formats + System Health) */}
      {activeTab === 'overview' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 7-Day Traffic & Downloads Dual Bar Chart */}
          <section className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-bold text-zinc-900">
                  {t('charts.dailyTitle')}
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-zinc-600">
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-300" />
                  {t('charts.legendViews')}
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                  {t('charts.legendDownloads')}
                </span>
              </div>
            </div>

            <div className="mt-6 grid h-52 grid-cols-7 items-end gap-3">
              {data.dailyActivity.map((day) => {
                const viewPct = Math.max(
                  6,
                  Math.round((day.views / maxDailyMetric) * 100)
                );
                const dlPct = Math.max(
                  6,
                  Math.round((day.downloads / maxDailyMetric) * 100)
                );
                return (
                  <div
                    key={day.date}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <span className="font-mono text-[10px] font-bold text-zinc-500">
                      {day.views}/{day.downloads}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center gap-1">
                      <div
                        title={`${t('charts.legendViews')}: ${day.views}`}
                        className="w-1/2 rounded-t-lg bg-zinc-300 transition-all duration-300"
                        style={{ height: `${viewPct}%` }}
                      />
                      <div
                        title={`${t('charts.legendDownloads')}: ${day.downloads}`}
                        className="w-1/2 rounded-t-lg bg-emerald-600 transition-all duration-300"
                        style={{ height: `${dlPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-400">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Breakdown by QR Type + Export Format Split */}
          <section className="min-w-0 space-y-6 rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-bold text-zinc-900">
                  {t('charts.typeTitle')}
                </h2>
              </div>

              <div className="mt-4 space-y-2.5">
                {data.typeBreakdown.map((item) => (
                  <div key={item.type}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800">
                        {tTabs(item.type)}
                      </span>
                      <span className="font-mono text-zinc-500">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {t('charts.formatTitle')}
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <Sparkles className="h-3 w-3" />
                  {t('kpi.imageQrCount', {
                    count: data.summary.imageQrDownloads,
                  })}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {data.formatBreakdown.map((f) => (
                  <div
                    key={f.format}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-center"
                  >
                    <p className="text-[11px] font-bold uppercase text-zinc-500">
                      {f.format}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-zinc-900">
                      {f.count}
                    </p>
                    <p className="text-[10px] text-zinc-400">{f.percentage}%</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* System Health & Flags */}
          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio lg:col-span-12">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-zinc-500" />
              <h2 className="text-sm font-bold text-zinc-900">
                {t('system.title')}
              </h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatusTile
                label={t('system.supabase')}
                value={
                  data.system.supabaseConnected
                    ? t('system.connected')
                    : t('system.localMode')
                }
                ok={data.system.supabaseConnected}
              />
              <StatusTile
                label={t('system.serviceRole')}
                value={
                  data.system.serviceRoleConfigured
                    ? t('system.enabled')
                    : t('system.missing')
                }
                ok={data.system.serviceRoleConfigured}
              />
              <StatusTile
                label={t('system.analyticsStorage')}
                value={
                  data.system.analyticsStorage === 'supabase'
                    ? t('system.supabaseTable')
                    : t('system.localMode')
                }
                ok={data.system.analyticsStorage === 'supabase'}
              />
              <StatusTile
                label={t('system.dynamicQr')}
                value={
                  data.system.dynamicQrEnabled
                    ? t('system.enabled')
                    : t('system.hidden')
                }
                ok={data.system.dynamicQrEnabled}
              />
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Members Table */}
      {activeTab === 'members' && (
        <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder={t('members.searchPlaceholder')}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-3.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="py-3 pr-4">{t('members.colName')}</th>
                  <th className="py-3 pr-4">{t('members.colProvider')}</th>
                  <th className="py-3 pr-4">{t('members.colQrs')}</th>
                  <th className="py-3 pr-4">{t('members.colJoined')}</th>
                  <th className="py-3">{t('members.colLastLogin')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-zinc-400"
                    >
                      {t('members.empty')}
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-zinc-900">
                            {member.name}
                          </span>
                          {member.isAdmin && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {t('members.adminBadge')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500">
                          {member.email}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-zinc-700">
                          {member.provider}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-zinc-900">
                        {member.qrCount}
                      </td>
                      <td className="py-3 pr-4 text-zinc-500">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-zinc-500">
                        {member.lastSignInAt
                          ? new Date(member.lastSignInAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: Dynamic QR Codes */}
      {activeTab === 'dynamic' && (
        <div className="mt-6 space-y-6">
          {data.system.supabaseConnected &&
            data.system.dynamicStorage === 'local' && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">{t('dynamic.tableNoticeTitle')}</p>
                  <p className="mt-0.5 text-amber-800">
                    {t('dynamic.tableNoticeDesc')}
                  </p>
                </div>
              </div>
            )}

          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard
              icon={Crown}
              label={t('dynamic.kpiTotal')}
              value={data.summary.totalDynamicQrs.toLocaleString()}
              sublabel={t('dynamic.kpiStorageSub', {
                storage:
                  data.system.dynamicStorage === 'supabase'
                    ? 'Supabase DB'
                    : 'Local JSON',
              })}
              accent="bg-orange-50 text-orange-600"
            />
            <KpiCard
              icon={Link2}
              label={t('dynamic.kpiActive')}
              value={data.dynamicQrs
                .filter((d) => d.isActive)
                .length.toLocaleString()}
              sublabel={t('dynamic.kpiPausedSub', {
                count: data.dynamicQrs.filter((d) => !d.isActive).length,
              })}
              accent="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              icon={ScanLine}
              label={t('dynamic.kpiScans')}
              value={data.summary.totalDynamicScans.toLocaleString()}
              sublabel={t('dynamic.kpiScansSub')}
              accent="bg-sky-50 text-sky-700"
            />
          </div>

          <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={dynamicQuery}
                onChange={(e) => setDynamicQuery(e.target.value)}
                placeholder={t('dynamic.searchPlaceholder')}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-3.5 text-xs text-zinc-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <th className="py-3 pr-4">{t('dynamic.colLabel')}</th>
                    <th className="py-3 pr-4">{t('dynamic.colShortLink')}</th>
                    <th className="py-3 pr-4">{t('dynamic.colOwner')}</th>
                    <th className="py-3 pr-4">{t('dynamic.colScans')}</th>
                    <th className="py-3 pr-4">{t('dynamic.colStatus')}</th>
                    <th className="py-3 pr-4">{t('dynamic.colCreated')}</th>
                    <th className="py-3 text-right">{t('dynamic.colAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredDynamicQrs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-zinc-400"
                      >
                        {t('dynamic.empty')}
                      </td>
                    </tr>
                  ) : (
                    filteredDynamicQrs.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-50/70">
                        <td className="max-w-xs py-3 pr-4">
                          <p className="truncate font-bold text-zinc-900">
                            {item.label}
                          </p>
                          <p className="truncate font-mono text-[11px] text-zinc-500">
                            {item.targetUrl}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <a
                            href={`/r/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 font-mono text-[11px] font-bold text-orange-700 hover:bg-orange-100"
                          >
                            <span>/r/{item.slug}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                        <td className="py-3 pr-4 text-zinc-600">
                          {item.ownerEmail}
                        </td>
                        <td className="py-3 pr-4 font-mono font-bold text-zinc-900">
                          {item.scanCount.toLocaleString()}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-zinc-100 text-zinc-500'
                            }`}
                          >
                            {item.isActive
                              ? t('dynamic.active')
                              : t('dynamic.paused')}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-zinc-500">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            href={`/dashboard/dynamic/${item.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            <span>{t('dynamic.viewStats')}</span>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: All Saved QRs Table */}
      {activeTab === 'qrs' && (
        <section className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={qrQuery}
                onChange={(e) => setQrQuery(e.target.value)}
                placeholder={t('qrs.searchPlaceholder')}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-3.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={qrTypeFilter}
              onChange={(e) =>
                setQrTypeFilter(e.target.value as QrContentType | 'all')
              }
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="all">{t('qrs.allTypes')}</option>
              {(
                [
                  'url',
                  'wifi',
                  'vcard',
                  'text',
                  'email',
                  'whatsapp',
                  'promptpay',
                ] as QrContentType[]
              ).map((type) => (
                <option key={type} value={type}>
                  {tTabs(type)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="py-3 pr-4">{t('qrs.colType')}</th>
                  <th className="py-3 pr-4">{t('qrs.colLabel')}</th>
                  <th className="py-3 pr-4">{t('qrs.colOwner')}</th>
                  <th className="py-3 pr-4">{t('qrs.colCreated')}</th>
                  <th className="py-3 text-right">{t('qrs.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredQrs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-zinc-400"
                    >
                      {t('qrs.empty')}
                    </td>
                  </tr>
                ) : (
                  filteredQrs.map((qr) => (
                    <tr key={qr.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                          {tTabs(qr.type)}
                        </span>
                      </td>
                      <td className="max-w-xs py-3 pr-4">
                        <p className="truncate font-bold text-zinc-900">
                          {qr.label}
                        </p>
                        <p className="truncate font-mono text-[11px] text-zinc-500">
                          {qr.payload}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-zinc-600">
                        {qr.ownerEmail}
                      </td>
                      <td className="py-3 pr-4 text-zinc-500">
                        {new Date(qr.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteQr(qr.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t('qrs.delete')}</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: Prank Lock Minigame Analytics */}
      {activeTab === 'prank' && (
        <div className="mt-6 space-y-6">
          {/* 4 Prank KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              icon={Gamepad2}
              label={t('prank.kpiPlays')}
              value={data.prankStats.totalPlays.toLocaleString()}
              sublabel={t('prank.kpiDownloadsSub', {
                count: data.prankStats.prankDownloads,
              })}
              accent="bg-zinc-900 text-white"
            />
            <KpiCard
              icon={Trophy}
              label={t('prank.kpiWins')}
              value={data.prankStats.totalWins.toLocaleString()}
              sublabel={t('prank.kpiWinRateSub', {
                rate: data.prankStats.winRate,
              })}
              accent="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              icon={Flame}
              label={t('prank.kpiFails')}
              value={data.prankStats.totalFails.toLocaleString()}
              sublabel={t('prank.kpiAvgFailsSub', {
                avg: data.prankStats.avgFailsPerPlay,
              })}
              accent="bg-rose-50 text-rose-700"
            />
            <KpiCard
              icon={Download}
              label={t('prank.kpiCreated')}
              value={data.prankStats.prankDownloads.toLocaleString()}
              sublabel={t('prank.kpiCreatedSub')}
              accent="bg-amber-50 text-amber-700"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 7-Day Prank Plays vs Wins Chart */}
            <section className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-zinc-500" />
                  <h2 className="text-sm font-bold text-zinc-900">
                    {t('prank.dailyTitle')}
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-zinc-600">
                    <span className="h-2.5 w-2.5 rounded-sm bg-zinc-900" />
                    {t('prank.legendPlays')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    {t('prank.legendWins')}
                  </span>
                </div>
              </div>

              {(() => {
                const maxVal = Math.max(
                  1,
                  ...data.prankStats.dailyPrank.flatMap((d) => [d.plays, d.wins])
                );
                return (
                  <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3">
                    {data.prankStats.dailyPrank.map((day) => {
                      const pH =
                        day.plays > 0
                          ? Math.max(10, Math.round((day.plays / maxVal) * 100))
                          : 4;
                      const wH =
                        day.wins > 0
                          ? Math.max(10, Math.round((day.wins / maxVal) * 100))
                          : 4;
                      return (
                        <div
                          key={day.date}
                          className="flex flex-1 flex-col items-center gap-1.5"
                        >
                          <span className="font-mono text-[10px] font-bold text-zinc-500">
                            {day.plays}/{day.wins}
                          </span>
                          <div className="flex h-32 w-full items-end justify-center gap-1">
                            <div
                              className={`w-1/2 rounded-t-md ${
                                day.plays > 0 ? 'bg-zinc-900' : 'bg-zinc-100'
                              }`}
                              style={{ height: `${pH}%` }}
                              title={`${day.date} Plays: ${day.plays}`}
                            />
                            <div
                              className={`w-1/2 rounded-t-md ${
                                day.wins > 0 ? 'bg-emerald-500' : 'bg-zinc-100'
                              }`}
                              style={{ height: `${wH}%` }}
                              title={`${day.date} Wins: ${day.wins}`}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-zinc-500">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>

            {/* Per-Game Breakdown (Which game trolls friends the hardest!) */}
            <section className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6 lg:col-span-6">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-bold text-zinc-900">
                  {t('prank.gameBreakdownTitle')}
                </h2>
              </div>

              <div className="mt-4 space-y-3">
                {data.prankStats.gameBreakdown.map((g) => {
                  const maxActivity = Math.max(
                    1,
                    ...data.prankStats.gameBreakdown.map(
                      (x) => x.plays + x.fails
                    )
                  );
                  const barPct = Math.round(
                    ((g.plays + g.fails) / maxActivity) * 100
                  );
                  const safeName = (
                    [
                      'blind-timer',
                      'hold-unlock',
                      'slippery-slider',
                      'dodging-boss',
                      'troll-captcha',
                      'shaky-maze',
                      'fake-loading',
                      'color-liar',
                      'reverse-math',
                      'bomb-defuse',
                      'invisible-target',
                      'simon-troll',
                      'random',
                      'custom',
                      'gauntlet',
                      'all-games',
                    ] as const
                  ).includes(g.gameId as never)
                    ? tPrankGames(g.gameId as never)
                    : g.gameId;

                  return (
                    <div key={g.gameId}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-zinc-800">
                          {safeName}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {t('prank.gameStatsRow', {
                            plays: g.plays,
                            wins: g.wins,
                            fails: g.fails,
                          })}
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-zinc-900 transition-all"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Recent Prank Activity Log */}
          <section className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-6">
            <h2 className="text-sm font-bold text-zinc-900">
              {t('prank.recentTitle')}
            </h2>

            {data.prankStats.recentEvents.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 py-8 text-center text-xs font-medium text-zinc-500">
                {t('prank.recentEmpty')}
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-100 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      <th className="pb-2.5 pr-4">{t('prank.colTime')}</th>
                      <th className="pb-2.5 pr-4">{t('prank.colEvent')}</th>
                      <th className="pb-2.5 pr-4">{t('prank.colGame')}</th>
                      <th className="pb-2.5 pr-4">{t('prank.colDetail')}</th>
                      <th className="pb-2.5">{t('prank.colCountry')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {data.prankStats.recentEvents.map((ev) => {
                      const badgeStyle =
                        ev.eventType === 'prank_win'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ev.eventType === 'prank_stage_win'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ev.eventType === 'prank_fail'
                              ? 'bg-rose-50 text-rose-700'
                              : ev.eventType === 'prank_stage_start'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-zinc-100 text-zinc-800';
                      return (
                        <tr key={ev.id} className="text-zinc-700">
                          <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-500">
                            {new Date(ev.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                            >
                              {t(`prank.eventLabels.${ev.eventType}`)}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 font-semibold text-zinc-900">
                            {ev.gameId}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-500">
                            {ev.detail ?? '—'}
                          </td>
                          <td className="py-2.5">
                            <span className="inline-flex items-center gap-1 text-zinc-600">
                              <Globe className="h-3 w-3 text-zinc-400" />
                              {ev.country ?? '—'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
      {/* TAB: Support Tickets Management */}
      {activeTab === 'support' && (
        <AdminSupportPanel onOpenCountChange={setOpenSupportCount} />
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sublabel,
  accent,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  sublabel?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-500">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${accent}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900">
        {value}
      </p>
      {sublabel && (
        <p className="mt-1 text-[11px] font-medium text-zinc-500">{sublabel}</p>
      )}
    </div>
  );
}

function StatusTile({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-zinc-50/80 px-4 py-3">
      <span className="text-xs font-semibold text-zinc-700">{label}</span>
      <span
        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ok
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-zinc-200 text-zinc-600'
          }`}
      >
        {value}
      </span>
    </div>
  );
}
