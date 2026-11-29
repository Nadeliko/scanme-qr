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
  AdminFormatStat,
  AdminOverviewPayload,
  AdminQrRow,
  AdminTypeStat,
  AdminUserRow,
} from '@/features/admin/types';
import {
  listAllLocalSavedQrs,
  listAllLocalUsers,
} from '@/features/auth/userStore';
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
];

interface RawSavedQrRow {
  id: string;
  user_id: string;
  label: string;
  type: QrContentType;
  payload: string;
  created_at: string;
}

function buildLast7Days(events: AnalyticsEventRecord[]): AdminDailyStat[] {
  const today = new Date();
  const days: AdminDailyStat[] = [];
  const map = new Map<string, AdminDailyStat>();

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const stat: AdminDailyStat = {
      date: iso,
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      views: 0,
      downloads: 0,
      scans: 0,
    };
    days.push(stat);
    map.set(iso, stat);
  }

  for (const ev of events) {
    const key = ev.created_at.slice(0, 10);
    const bucket = map.get(key);
    if (!bucket) continue;
    if (ev.event_type === 'page_view') bucket.views += 1;
    else if (ev.event_type === 'qr_download') bucket.downloads += 1;
    else if (ev.event_type === 'qr_scan') bucket.scans += 1;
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
  let analyticsEvents: AnalyticsEventRecord[] = [];
  let analyticsStorage: 'supabase' | 'local' = 'local';

  if (supabaseConnected && adminClient) {
    const [usersRes, qrsRes, eventsRes] = await Promise.all([
      adminClient.auth.admin.listUsers({ page: 1, perPage: 200 }),
      adminClient
        .from('saved_qrs')
        .select('id, user_id, label, type, payload, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      adminClient
        .from('analytics_events')
        .select(
          'id, event_type, qr_type, format, is_image_qr, is_member, locale, country, path, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(2000),
    ]);

    const sbUsers = usersRes.data?.users ?? [];
    const sbQrs = (qrsRes.data ?? []) as RawSavedQrRow[];

    if (!eventsRes.error && Array.isArray(eventsRes.data)) {
      analyticsEvents = eventsRes.data as AnalyticsEventRecord[];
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
  } else if (supabaseConnected) {
    analyticsEvents = readLocalAnalyticsEvents();
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: qrsData } = await supabase
        .from('saved_qrs')
        .select('id, user_id, label, type, payload, created_at')
        .order('created_at', { ascending: false })
        .limit(200);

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
  }

  const pageViews = analyticsEvents.filter((e) => e.event_type === 'page_view');
  const downloads = analyticsEvents.filter((e) => e.event_type === 'qr_download');
  const scans = analyticsEvents.filter((e) => e.event_type === 'qr_scan');
  const guestDownloads = downloads.filter((d) => !d.is_member).length;
  const memberDownloads = downloads.filter((d) => d.is_member).length;
  const imageQrDownloads = downloads.filter((d) => d.is_image_qr).length;

  const dailyActivity = buildLast7Days(analyticsEvents);
  const { typeBreakdown, topType } = buildTypeBreakdown(downloads, recentQrs);
  const formatBreakdown = buildFormatBreakdown(downloads);

  const payload: AdminOverviewPayload = {
    summary: {
      totalUsers: users.length,
      totalSavedQrs: recentQrs.length,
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
    users,
    recentQrs,
    system: {
      supabaseConnected,
      serviceRoleConfigured: Boolean(adminClient),
      analyticsStorage,
      adminCount: getAdminEmails().length,
      dynamicQrEnabled: FEATURE_FLAGS.SHOW_DYNAMIC_QR,
      qrChainEnabled: FEATURE_FLAGS.SHOW_QR_CHAIN_GAME,
    },
  };

  return NextResponse.json(payload);
}
