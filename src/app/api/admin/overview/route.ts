import { NextResponse } from 'next/server';
import { FEATURE_FLAGS } from '@/config/features';
import {
  getAdminEmails,
  getSupabaseAdminClient,
  isAdminEmail,
  verifyAdminRequest,
} from '@/features/admin/adminAuth';
import type {
  AdminDailyStat,
  AdminDynamicQrRow,
  AdminFormatStat,
  AdminOverviewPayload,
  AdminPrankDailyStat,
  AdminPrankEventRow,
  AdminPrankGameStat,
  AdminPrankStats,
  AdminQrRow,
  AdminTypeStat,
  AdminUserRow,
} from '@/features/admin/types';
import {
  listAllLocalSavedQrs,
  listAllLocalUsers,
} from '@/features/auth/userStore';
import { listAllLocalDynamicQrs } from '@/features/dynamic-qr/localDynamicStore';
import type { QrContentType } from '@/features/qr-generator/types';
import {
  readLocalAnalyticsEvents,
  type AnalyticsEventRecord,
} from '@/lib/analytics/localAnalyticsStore';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const ALL_QR_TYPES: QrContentType[] = [
  'url',
  'wifi',
  'vcard',
  'text',
  'email',
  'whatsapp',
  'promptpay',
  'prank',
];

const ALL_PRANK_GAME_IDS = [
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
] as const;

type ClassifiedPrankKind =
  | 'prank_start'
  | 'prank_fail'
  | 'prank_win'
  | 'prank_stage_start'
  | 'prank_stage_win';

const PRANK_INTERNAL_PATHS = new Set([
  '/play/start',
  '/play/fail',
  '/play/win',
  '/play/stage-start',
  '/play/stage-win',
]);

/** Convert any ISO timestamp or Date into a YYYY-MM-DD key in Asia/Bangkok (UTC+7). */
function toBkkDateKey(input: string | Date): string {
  const ms = typeof input === 'string' ? Date.parse(input) : input.getTime();
  if (Number.isNaN(ms)) return '';
  const bkk = new Date(ms + 7 * 60 * 60 * 1000);
  return bkk.toISOString().slice(0, 10);
}

/** Build last 7 calendar days anchored in Asia/Bangkok (UTC+7). */
function getLast7BkkDays(): Array<{ iso: string; label: string }> {
  const nowBkkMs = Date.now() + 7 * 60 * 60 * 1000;
  const out: Array<{ iso: string; label: string }> = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(nowBkkMs - i * 24 * 60 * 60 * 1000);
    const iso = d.toISOString().slice(0, 10);
    const day = Number(iso.slice(8, 10));
    const month = Number(iso.slice(5, 7));
    out.push({ iso, label: `${day}/${month}` });
  }
  return out;
}

/**
 * Supabase PostgREST caps a single .select() at 1,000 rows by default.
 * Paginate with .range() up to 10,000 rows so previous days are NEVER truncated
 * even when prank minigames generate high event volume today!
 */
async function fetchPaginatedAnalyticsEvents(
  adminClient: NonNullable<ReturnType<typeof getSupabaseAdminClient>>
): Promise<{ events: AnalyticsEventRecord[]; ok: boolean }> {
  const PAGE_SIZE = 1000;
  const MAX_PAGES = 10;
  const all: AnalyticsEventRecord[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await adminClient
      .from('analytics_events')
      .select(
        'id, event_type, qr_type, format, is_image_qr, is_member, locale, country, path, created_at'
      )
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error || !Array.isArray(data)) {
      if (page === 0) return { events: [], ok: false };
      break;
    }

    all.push(...(data as AnalyticsEventRecord[]));
    if (data.length < PAGE_SIZE) break;
  }

  return { events: all, ok: true };
}

function classifyPrankEvent(
  e: AnalyticsEventRecord
): ClassifiedPrankKind | null {
  if (
    e.event_type === 'prank_start' ||
    e.event_type === 'prank_fail' ||
    e.event_type === 'prank_win' ||
    e.event_type === 'prank_stage_start' ||
    e.event_type === 'prank_stage_win'
  ) {
    return e.event_type;
  }
  if (e.event_type === 'page_view' && e.path) {
    if (e.path === '/play/start') return 'prank_start';
    if (e.path === '/play/fail') return 'prank_fail';
    if (e.path === '/play/win') return 'prank_win';
    if (e.path === '/play/stage-start') return 'prank_stage_start';
    if (e.path === '/play/stage-win') return 'prank_stage_win';
  }
  return null;
}

function buildPrankStats(
  events: AnalyticsEventRecord[],
  downloads: AnalyticsEventRecord[]
): AdminPrankStats {
  const prankDownloads = downloads.filter((d) => d.qr_type === 'prank').length;
  const prankEvents: Array<{
    ev: AnalyticsEventRecord;
    kind: ClassifiedPrankKind;
  }> = [];

  for (const ev of events) {
    const kind = classifyPrankEvent(ev);
    if (kind) prankEvents.push({ ev, kind });
  }

  const totalPlays = prankEvents.filter((x) => x.kind === 'prank_start').length;
  const totalWins = prankEvents.filter((x) => x.kind === 'prank_win').length;
  const totalFails = prankEvents.filter((x) => x.kind === 'prank_fail').length;
  const winRate =
    totalPlays > 0 ? Math.min(100, Math.round((totalWins / totalPlays) * 100)) : 0;
  const avgFailsPerPlay =
    totalPlays > 0 ? Math.round((totalFails / totalPlays) * 10) / 10 : 0;

  // 7-day Plays vs Wins (Asia/Bangkok calendar days)
  const dailyPrank: AdminPrankDailyStat[] = [];
  const dayMap = new Map<string, AdminPrankDailyStat>();
  for (const { iso, label } of getLast7BkkDays()) {
    const bucket: AdminPrankDailyStat = {
      date: iso,
      label,
      plays: 0,
      wins: 0,
    };
    dailyPrank.push(bucket);
    dayMap.set(iso, bucket);
  }

  // Per-game breakdown
  const gameMap = new Map<string, AdminPrankGameStat>();
  for (const id of ALL_PRANK_GAME_IDS) {
    gameMap.set(id, { gameId: id, plays: 0, wins: 0, fails: 0 });
  }

  for (const { ev, kind } of prankEvents) {
    const dayKey = toBkkDateKey(ev.created_at);
    const dayBucket = dayMap.get(dayKey);
    if (dayBucket) {
      if (kind === 'prank_start') dayBucket.plays += 1;
      else if (kind === 'prank_win') dayBucket.wins += 1;
    }

    const gId = ev.qr_type;
    if (gId) {
      if (!gameMap.has(gId)) {
        gameMap.set(gId, { gameId: gId, plays: 0, wins: 0, fails: 0 });
      }
      const gStat = gameMap.get(gId)!;
      if (kind === 'prank_start' || kind === 'prank_stage_start') {
        gStat.plays += 1;
      } else if (kind === 'prank_win' || kind === 'prank_stage_win') {
        gStat.wins += 1;
      } else if (kind === 'prank_fail') {
        gStat.fails += 1;
      }
    }
  }

  const gameBreakdown = Array.from(gameMap.values()).sort(
    (a, b) => b.plays + b.fails - (a.plays + a.fails)
  );

  const recentEvents: AdminPrankEventRow[] = prankEvents
    .slice(0, 40)
    .map(({ ev, kind }) => ({
      id: ev.id,
      eventType: kind,
      gameId: ev.qr_type ?? 'unknown',
      detail: ev.format ?? null,
      country: ev.country ?? null,
      locale: ev.locale ?? null,
      createdAt: ev.created_at,
    }));

  return {
    prankDownloads,
    totalPlays,
    totalWins,
    totalFails,
    winRate,
    avgFailsPerPlay,
    dailyPrank,
    gameBreakdown,
    recentEvents,
  };
}

interface RawSavedQrRow {
  id: string;
  user_id: string;
  label: string;
  type: QrContentType;
  payload: string;
  created_at: string;
}

interface RawDynamicQrRow {
  id: string;
  user_id: string;
  slug: string;
  label: string;
  target_url: string;
  is_active: boolean;
  scan_count: number;
  last_scanned_at: string | null;
  created_at: string;
  updated_at: string;
}

function buildLast7Days(events: AnalyticsEventRecord[]): AdminDailyStat[] {
  const days: AdminDailyStat[] = [];
  const map = new Map<string, AdminDailyStat>();

  for (const { iso, label } of getLast7BkkDays()) {
    const stat: AdminDailyStat = {
      date: iso,
      label,
      views: 0,
      downloads: 0,
      scans: 0,
    };
    days.push(stat);
    map.set(iso, stat);
  }

  for (const ev of events) {
    const key = toBkkDateKey(ev.created_at);
    const bucket = map.get(key);
    if (!bucket) continue;
    if (
      ev.event_type === 'page_view' &&
      (!ev.path || !PRANK_INTERNAL_PATHS.has(ev.path))
    ) {
      bucket.views += 1;
    } else if (ev.event_type === 'qr_download') {
      bucket.downloads += 1;
    } else if (ev.event_type === 'qr_scan') {
      bucket.scans += 1;
    }
  }

  return days;
}

function buildTypeBreakdown(
  downloads: AnalyticsEventRecord[],
  savedQrs: Array<{ type: QrContentType }>
): {
  typeBreakdown: AdminTypeStat[];
  topType: QrContentType | null;
} {
  const counts = new Map<QrContentType, number>();
  for (const t of ALL_QR_TYPES) counts.set(t, 0);

  // Prefer real download events (includes free guests); fall back to savedQrs if no downloads yet
  const sourceTypes: string[] =
    downloads.length > 0
      ? downloads.map((d) => d.qr_type ?? '').filter(Boolean)
      : savedQrs.map((q) => q.type);

  for (const rawType of sourceTypes) {
    if (counts.has(rawType as QrContentType)) {
      const k = rawType as QrContentType;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }

  const total = sourceTypes.length;
  const stats: AdminTypeStat[] = ALL_QR_TYPES.map((type) => {
    const count = counts.get(type) ?? 0;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return { type, count, percentage };
  }).sort((a, b) => b.count - a.count);

  const topType = stats[0] && stats[0].count > 0 ? stats[0].type : null;
  return { typeBreakdown: stats, topType };
}

function buildFormatBreakdown(
  downloads: AnalyticsEventRecord[]
): AdminFormatStat[] {
  const formats: Array<'png' | 'svg' | 'pdf'> = ['png', 'svg', 'pdf'];
  const counts = new Map<'png' | 'svg' | 'pdf', number>([
    ['png', 0],
    ['svg', 0],
    ['pdf', 0],
  ]);

  for (const d of downloads) {
    if (d.format === 'png' || d.format === 'svg' || d.format === 'pdf') {
      counts.set(d.format, (counts.get(d.format) ?? 0) + 1);
    }
  }

  const total = downloads.length;
  return formats.map((format) => {
    const count = counts.get(format) ?? 0;
    return {
      format,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });
}

export async function GET() {
  const authCheck = await verifyAdminRequest();
  if (!authCheck.isAuthenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!authCheck.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { isConfigured: supabaseConnected } = getSupabaseConfig();
  const adminClient = getSupabaseAdminClient();

  let users: AdminUserRow[] = [];
  let recentQrs: AdminQrRow[] = [];
  let dynamicQrs: AdminDynamicQrRow[] = [];
  let analyticsEvents: AnalyticsEventRecord[] = [];
  let analyticsStorage: 'supabase' | 'local' = 'local';
  let dynamicStorage: 'supabase' | 'local' = 'local';

  if (supabaseConnected && adminClient) {
    const [usersRes, qrsRes, dynRes, eventsPaginated] = await Promise.all([
      adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
      adminClient
        .from('saved_qrs')
        .select('id, user_id, label, type, payload, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      adminClient
        .from('dynamic_qrs')
        .select(
          'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
        )
        .order('created_at', { ascending: false })
        .limit(200),
      fetchPaginatedAnalyticsEvents(adminClient),
    ]);

    const sbUsers = usersRes.data?.users ?? [];
    const sbQrs = (qrsRes.data ?? []) as RawSavedQrRow[];

    if (eventsPaginated.ok) {
      analyticsEvents = eventsPaginated.events;
      analyticsStorage = 'supabase';
    } else {
      analyticsEvents = readLocalAnalyticsEvents();
      analyticsStorage = 'local';
    }

    const emailById = new Map<string, string>();
    const qrCountByUser = new Map<string, number>();

    for (const qr of sbQrs) {
      qrCountByUser.set(qr.user_id, (qrCountByUser.get(qr.user_id) ?? 0) + 1);
    }

    users = sbUsers.map((u) => {
      const email = u.email ?? '';
      emailById.set(u.id, email);
      const meta = u.user_metadata ?? {};
      const name =
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        email.split('@')[0] ||
        'Member';
      const provider =
        (typeof u.app_metadata?.provider === 'string' &&
          u.app_metadata.provider) ||
        'email';

      return {
        id: u.id,
        name,
        email,
        provider,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        qrCount: qrCountByUser.get(u.id) ?? 0,
        isAdmin: isAdminEmail(email),
      };
    });

    recentQrs = sbQrs.map((qr) => ({
      id: qr.id,
      userId: qr.user_id,
      ownerEmail: emailById.get(qr.user_id) ?? 'Unknown',
      label: qr.label,
      type: qr.type,
      payload: qr.payload,
      createdAt: qr.created_at,
    }));

    if (!dynRes.error && Array.isArray(dynRes.data)) {
      dynamicStorage = 'supabase';
      dynamicQrs = (dynRes.data as RawDynamicQrRow[]).map((d) => ({
        id: d.id,
        userId: d.user_id,
        ownerEmail: emailById.get(d.user_id) ?? 'Unknown',
        slug: d.slug,
        label: d.label,
        targetUrl: d.target_url,
        isActive: d.is_active,
        scanCount: d.scan_count,
        lastScannedAt: d.last_scanned_at,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));
    } else {
      dynamicStorage = 'local';
      dynamicQrs = listAllLocalDynamicQrs().map((d) => ({
        ...d,
        ownerEmail: emailById.get(d.userId) ?? 'Unknown',
      }));
    }
  } else if (supabaseConnected) {
    analyticsEvents = readLocalAnalyticsEvents();
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const [{ data: qrsData }, { data: dynData, error: dynErr }] =
        await Promise.all([
          supabase
            .from('saved_qrs')
            .select('id, user_id, label, type, payload, created_at')
            .order('created_at', { ascending: false })
            .limit(200),
          supabase
            .from('dynamic_qrs')
            .select(
              'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
            )
            .order('created_at', { ascending: false })
            .limit(200),
        ]);

      const sbQrs = (qrsData ?? []) as RawSavedQrRow[];
      const email = user?.email ?? authCheck.email ?? '';

      if (user) {
        const meta = user.user_metadata ?? {};
        users = [
          {
            id: user.id,
            name:
              (typeof meta.full_name === 'string' && meta.full_name) ||
              email.split('@')[0] ||
              'Admin',
            email,
            provider:
              (typeof user.app_metadata?.provider === 'string' &&
                user.app_metadata.provider) ||
              'email',
            createdAt: user.created_at,
            lastSignInAt: user.last_sign_in_at ?? null,
            qrCount: sbQrs.length,
            isAdmin: true,
          },
        ];
      }

      recentQrs = sbQrs.map((qr) => ({
        id: qr.id,
        userId: qr.user_id,
        ownerEmail: email,
        label: qr.label,
        type: qr.type,
        payload: qr.payload,
        createdAt: qr.created_at,
      }));

      if (!dynErr && Array.isArray(dynData)) {
        dynamicStorage = 'supabase';
        dynamicQrs = (dynData as RawDynamicQrRow[]).map((d) => ({
          id: d.id,
          userId: d.user_id,
          ownerEmail: email,
          slug: d.slug,
          label: d.label,
          targetUrl: d.target_url,
          isActive: d.is_active,
          scanCount: d.scan_count,
          lastScannedAt: d.last_scanned_at,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
      } else {
        dynamicQrs = listAllLocalDynamicQrs().map((d) => ({
          ...d,
          ownerEmail: email || 'Unknown',
        }));
      }
    }
  } else {
    analyticsEvents = readLocalAnalyticsEvents();
    const localUsers = listAllLocalUsers();
    const localQrs = listAllLocalSavedQrs();
    const emailById = new Map(localUsers.map((u) => [u.id, u.email]));
    const countByUser = new Map<string, number>();

    for (const qr of localQrs) {
      countByUser.set(qr.userId, (countByUser.get(qr.userId) ?? 0) + 1);
    }

    users = localUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      provider: 'email',
      createdAt: u.createdAt,
      lastSignInAt: null,
      qrCount: countByUser.get(u.id) ?? 0,
      isAdmin: isAdminEmail(u.email),
    }));

    recentQrs = localQrs.map((qr) => ({
      id: qr.id,
      userId: qr.userId,
      ownerEmail: emailById.get(qr.userId) ?? 'Unknown',
      label: qr.label,
      type: qr.type,
      payload: qr.payload,
      createdAt: qr.createdAt,
    }));

    dynamicQrs = listAllLocalDynamicQrs().map((d) => ({
      ...d,
      ownerEmail: emailById.get(d.userId) ?? 'Unknown',
    }));
  }

  const pageViews = analyticsEvents.filter(
    (e) =>
      e.event_type === 'page_view' &&
      (!e.path || !PRANK_INTERNAL_PATHS.has(e.path))
  );
  const downloads = analyticsEvents.filter((e) => e.event_type === 'qr_download');
  const scans = analyticsEvents.filter((e) => e.event_type === 'qr_scan');
  const guestDownloads = downloads.filter((d) => !d.is_member).length;
  const memberDownloads = downloads.filter((d) => d.is_member).length;
  const imageQrDownloads = downloads.filter((d) => d.is_image_qr).length;
  const totalDynamicScans = dynamicQrs.reduce((acc, d) => acc + d.scanCount, 0);

  const dailyActivity = buildLast7Days(analyticsEvents);
  const { typeBreakdown, topType } = buildTypeBreakdown(downloads, recentQrs);
  const formatBreakdown = buildFormatBreakdown(downloads);
  const prankStats = buildPrankStats(analyticsEvents, downloads);

  const payload: AdminOverviewPayload = {
    summary: {
      totalUsers: users.length,
      totalSavedQrs: recentQrs.length,
      totalDynamicQrs: dynamicQrs.length,
      totalDynamicScans,
      totalPageViews: pageViews.length,
      totalDownloads: downloads.length,
      guestDownloads,
      memberDownloads,
      totalScans: scans.length,
      imageQrDownloads,
      topType,
    },
    typeBreakdown,
    formatBreakdown,
    dailyActivity,
    prankStats,
    users,
    recentQrs,
    dynamicQrs,
    system: {
      supabaseConnected,
      serviceRoleConfigured: Boolean(adminClient),
      analyticsStorage,
      dynamicStorage,
      adminCount: getAdminEmails().length,
      dynamicQrEnabled: FEATURE_FLAGS.SHOW_DYNAMIC_QR,
      qrChainEnabled: FEATURE_FLAGS.SHOW_QR_CHAIN_GAME,
    },
  };

  return NextResponse.json(payload);
}
