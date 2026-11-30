import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/features/admin/adminAuth';
import {
  appendLocalAnalyticsEvent,
  type AnalyticsEventType,
} from '@/lib/analytics/localAnalyticsStore';

const ALLOWED_EVENTS = new Set<AnalyticsEventType>([
  'page_view',
  'qr_download',
  'qr_scan',
  'prank_start',
  'prank_fail',
  'prank_win',
  'prank_stage_start',
  'prank_stage_win',
]);

const GEO_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'x-country-code',
  'x-appengine-country',
] as const;

function readCountry(req: NextRequest): string | null {
  for (const h of GEO_HEADERS) {
    const val = req.headers.get(h)?.trim().toUpperCase();
    if (val && val.length === 2 && val !== 'XX') return val;
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      eventType?: string;
      qrType?: string | null;
      format?: string | null;
      isImageQr?: boolean;
      isMember?: boolean;
      locale?: string | null;
      path?: string | null;
    };

    if (!body.eventType || !ALLOWED_EVENTS.has(body.eventType as AnalyticsEventType)) {
      return NextResponse.json({ error: 'Invalid eventType' }, { status: 400 });
    }

    const eventType = body.eventType as AnalyticsEventType;
    const isPrankEvent =
      eventType === 'prank_start' ||
      eventType === 'prank_fail' ||
      eventType === 'prank_win' ||
      eventType === 'prank_stage_start' ||
      eventType === 'prank_stage_win';

    // Map prank_* events to /play/* paths with event_type='page_view'
    // so they pass the existing Supabase CHECK constraint without requiring any SQL migration.
    const supabaseEventType: AnalyticsEventType = isPrankEvent
      ? 'page_view'
      : eventType;
    const mappedPath =
      eventType === 'prank_start'
        ? '/play/start'
        : eventType === 'prank_fail'
          ? '/play/fail'
          : eventType === 'prank_win'
            ? '/play/win'
            : eventType === 'prank_stage_start'
              ? '/play/stage-start'
              : eventType === 'prank_stage_win'
                ? '/play/stage-win'
                : typeof body.path === 'string'
                  ? body.path.slice(0, 120)
                  : null;

    const row = {
      event_type: supabaseEventType,
      qr_type: typeof body.qrType === 'string' ? body.qrType.slice(0, 24) : null,
      format: typeof body.format === 'string' ? body.format.slice(0, 12) : null,
      is_image_qr: Boolean(body.isImageQr),
      is_member: Boolean(body.isMember),
      locale: typeof body.locale === 'string' ? body.locale.slice(0, 8) : null,
      country: readCountry(req),
      path: mappedPath,
    };

    const adminClient = getSupabaseAdminClient();
    if (adminClient) {
      const { error } = await adminClient.from('analytics_events').insert(row);
      if (!error) {
        return NextResponse.json({ ok: true, storage: 'supabase' });
      }
      // If table hasn't been created in Supabase SQL Editor yet, fall back locally without failing
    }

    appendLocalAnalyticsEvent(row);
    return NextResponse.json({ ok: true, storage: 'local' });
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
}
