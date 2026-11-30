import { NextRequest, NextResponse } from 'next/server';
import {
  getSupabaseAdminClient,
  verifyAdminRequest,
} from '@/features/admin/adminAuth';
import {
  deleteLocalDynamicQr,
  findLocalDynamicQrById,
  listLocalDynamicScans,
  normalizeTargetUrl,
  updateLocalDynamicQr,
} from '@/features/dynamic-qr/localDynamicStore';
import type {
  DynamicQrDetailPayload,
  DynamicQrItem,
  DynamicQrScanLog,
  ScanDeviceType,
} from '@/features/dynamic-qr/types';
import { getSupabaseServerClient } from '@/lib/supabase/server';

interface DynamicQrRow {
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

interface DynamicQrScanRow {
  id: string;
  qr_id: string;
  device_type: string;
  browser: string | null;
  country: string | null;
  scanned_at: string;
}

function mapRow(row: DynamicQrRow): DynamicQrItem {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    label: row.label,
    targetUrl: row.target_url,
    isActive: row.is_active,
    scanCount: row.scan_count,
    lastScannedAt: row.last_scanned_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeDevice(raw: string): ScanDeviceType {
  if (raw === 'mobile' || raw === 'tablet' || raw === 'desktop') return raw;
  return 'desktop';
}

function mapScanRow(row: DynamicQrScanRow): DynamicQrScanLog {
  return {
    id: row.id,
    qrId: row.qr_id,
    deviceType: normalizeDevice(row.device_type),
    browser: row.browser ?? 'Other',
    country: row.country ?? null,
    scannedAt: row.scanned_at,
  };
}

function buildDetailPayload(
  item: DynamicQrItem,
  scans: DynamicQrScanLog[]
): DynamicQrDetailPayload {
  const now = new Date();
  const dailyMap = new Map<string, number>();
  const dayKeys: Array<{ date: string; label: string }> = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    dailyMap.set(key, 0);
    dayKeys.push({ date: key, label });
  }

  let scansLast7Days = 0;
  const deviceCounts: Record<ScanDeviceType, number> = {
    mobile: 0,
    desktop: 0,
    tablet: 0,
  };

  for (const scan of scans) {
    const dateKey = scan.scannedAt.slice(0, 10);
    if (dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, (dailyMap.get(dateKey) ?? 0) + 1);
      scansLast7Days += 1;
    }
    deviceCounts[scan.deviceType] = (deviceCounts[scan.deviceType] ?? 0) + 1;
  }

  const totalLogged = scans.length;
  const deviceOrder: ScanDeviceType[] = ['mobile', 'desktop', 'tablet'];
  const deviceBreakdown = deviceOrder.map((device) => {
    const count = deviceCounts[device];
    const percentage =
      totalLogged > 0 ? Math.round((count / totalLogged) * 100) : 0;
    return { device, count, percentage };
  });

  return {
    item,
    stats: {
      scansLast7Days,
      dailyScans: dayKeys.map(({ date, label }) => ({
        date,
        label,
        count: dailyMap.get(date) ?? 0,
      })),
      deviceBreakdown,
    },
    recentScans: scans.slice(0, 50),
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyAdminRequest();
  if (!auth.isAuthenticated || !auth.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!auth.isPremium) {
    return NextResponse.json(
      { error: 'Premium plan required for Dynamic QR analytics.' },
      { status: 403 }
    );
  }

  let item: DynamicQrItem | null = null;
  let scans: DynamicQrScanLog[] = [];

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('dynamic_qrs')
      .select(
        'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
      )
      .eq('id', id)
      .eq('user_id', auth.userId)
      .single();

    if (!error && data) {
      item = mapRow(data as DynamicQrRow);
    }
  }

  if (!item) {
    item = findLocalDynamicQrById(auth.userId, id);
  }

  if (!item) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Fetch scan logs from Supabase (via adminClient or user client) with local fallback
  const adminClient = getSupabaseAdminClient();
  const scanClient = adminClient ?? supabase;
  let loadedFromDb = false;

  if (scanClient) {
    const { data: scanRows, error: scanErr } = await scanClient
      .from('dynamic_qr_scans')
      .select('id, qr_id, device_type, browser, country, scanned_at')
      .eq('qr_id', item.id)
      .order('scanned_at', { ascending: false })
      .limit(200);

    if (!scanErr && Array.isArray(scanRows)) {
      scans = (scanRows as DynamicQrScanRow[]).map(mapScanRow);
      loadedFromDb = true;
    }
  }

  if (!loadedFromDb) {
    scans = listLocalDynamicScans(item.id).slice(0, 200);
  }

  return NextResponse.json(buildDetailPayload(item, scans));
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyAdminRequest();
  if (!auth.isAuthenticated || !auth.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!auth.isPremium) {
    return NextResponse.json(
      { error: 'Premium plan required to update Dynamic QR codes.' },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      label?: string;
      targetUrl?: string;
      isActive?: boolean;
    };

    const patch: { label?: string; targetUrl?: string; isActive?: boolean } = {};

    if (typeof body.label === 'string' && body.label.trim()) {
      patch.label = body.label.trim();
    }
    if (typeof body.targetUrl === 'string') {
      const normalized = normalizeTargetUrl(body.targetUrl);
      if (!normalized) {
        return NextResponse.json(
          { error: 'Please enter a valid http:// or https:// destination URL.' },
          { status: 400 }
        );
      }
      patch.targetUrl = normalized;
    }
    if (typeof body.isActive === 'boolean') {
      patch.isActive = body.isActive;
    }

    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const dbPatch: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (patch.label !== undefined) dbPatch.label = patch.label;
      if (patch.targetUrl !== undefined) dbPatch.target_url = patch.targetUrl;
      if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;

      const { data, error } = await supabase
        .from('dynamic_qrs')
        .update(dbPatch)
        .eq('id', id)
        .eq('user_id', auth.userId)
        .select(
          'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
        )
        .single();

      if (!error && data) {
        return NextResponse.json({ item: mapRow(data as DynamicQrRow) });
      }

      const localUpdated = updateLocalDynamicQr(auth.userId, id, patch);
      if (localUpdated) {
        return NextResponse.json({ item: localUpdated });
      }
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const localUpdated = updateLocalDynamicQr(auth.userId, id, patch);
    if (!localUpdated) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ item: localUpdated });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyAdminRequest();
  if (!auth.isAuthenticated || !auth.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!auth.isPremium) {
    return NextResponse.json(
      { error: 'Premium plan required to delete Dynamic QR codes.' },
      { status: 403 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase
      .from('dynamic_qrs')
      .delete()
      .eq('id', id)
      .eq('user_id', auth.userId);

    if (!error) {
      return NextResponse.json({ ok: true });
    }

    const deletedLocal = deleteLocalDynamicQr(auth.userId, id);
    if (deletedLocal) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const deleted = deleteLocalDynamicQr(auth.userId, id);
  if (!deleted) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
