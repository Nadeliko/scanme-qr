import { NextRequest, NextResponse } from 'next/server';
import {
  getSupabaseAdminClient,
  verifyAdminRequest,
} from '@/features/admin/adminAuth';
import {
  createLocalDynamicQr,
  generateShortSlug,
  listLocalDynamicQrs,
  normalizeTargetUrl,
} from '@/features/dynamic-qr/localDynamicStore';
import type { DynamicQrItem } from '@/features/dynamic-qr/types';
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

export async function GET() {
  const auth = await verifyAdminRequest();
  if (!auth.isAuthenticated || !auth.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!auth.isPremium) {
    return NextResponse.json({
      items: [],
      isPremium: false,
      storage: 'locked',
    });
  }

  const db = getSupabaseAdminClient() ?? (await getSupabaseServerClient());
  if (db) {
    const { data, error } = await db
      .from('dynamic_qrs')
      .select(
        'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
      )
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      return NextResponse.json({
        items: (data as DynamicQrRow[]).map(mapRow),
        isPremium: true,
        storage: 'supabase',
      });
    }

    // Fallback to local store if dynamic_qrs table hasn't been created in Supabase SQL Editor yet
    return NextResponse.json({
      items: listLocalDynamicQrs(auth.userId),
      isPremium: true,
      storage: 'local',
    });
  }

  return NextResponse.json({
    items: listLocalDynamicQrs(auth.userId),
    isPremium: true,
    storage: 'local',
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest();
    if (!auth.isAuthenticated || !auth.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!auth.isPremium) {
      return NextResponse.json(
        { error: 'Premium plan required to create Dynamic QR codes.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      label?: string;
      targetUrl?: string;
    };

    const normalizedUrl = normalizeTargetUrl(body.targetUrl ?? '');
    if (!normalizedUrl) {
      return NextResponse.json(
        { error: 'Please enter a valid http:// or https:// destination URL.' },
        { status: 400 }
      );
    }

    const label = body.label?.trim() || normalizedUrl.slice(0, 48);
    const db = getSupabaseAdminClient() ?? (await getSupabaseServerClient());

    if (db) {
      const slug = generateShortSlug();
      const { data, error } = await db
        .from('dynamic_qrs')
        .insert({
          user_id: auth.userId,
          slug,
          label,
          target_url: normalizedUrl,
        })
        .select(
          'id, user_id, slug, label, target_url, is_active, scan_count, last_scanned_at, created_at, updated_at'
        )
        .single();

      if (!error && data) {
        return NextResponse.json(
          { item: mapRow(data as DynamicQrRow), storage: 'supabase' },
          { status: 201 }
        );
      }

      // Fallback locally if table doesn't exist yet
      const localItem = createLocalDynamicQr({
        userId: auth.userId,
        label,
        targetUrl: normalizedUrl,
      });
      return NextResponse.json(
        { item: localItem, storage: 'local' },
        { status: 201 }
      );
    }

    const localItem = createLocalDynamicQr({
      userId: auth.userId,
      label,
      targetUrl: normalizedUrl,
    });
    return NextResponse.json(
      { item: localItem, storage: 'local' },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}
