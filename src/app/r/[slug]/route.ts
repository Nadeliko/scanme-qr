import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/features/admin/adminAuth';
import {
  appendLocalDynamicScan,
  findAndIncrementLocalDynamicQrBySlug,
} from '@/features/dynamic-qr/localDynamicStore';
import type { ScanDeviceType } from '@/features/dynamic-qr/types';

function detectDeviceType(userAgent: string): ScanDeviceType {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini|line\//i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

function detectBrowser(userAgent: string): string {
  const ua = userAgent;
  if (/Line\//i.test(ua)) return 'LINE';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
  return 'Other';
}

function extractCountry(req: NextRequest): string | null {
  const raw =
    req.headers.get('x-vercel-ip-country') ||
    req.headers.get('cf-ipcountry') ||
    req.headers.get('x-country-code') ||
    null;
  return raw ? raw.trim().toUpperCase().slice(0, 4) : null;
}

/**
 * Fast Dynamic QR redirect endpoint: GET /r/[slug]
 * - Looks up the editable destination URL by slug
 * - Increments scan_count + last_scanned_at
 * - Logs device, browser & country analytics into dynamic_qr_scans
 * - Returns HTTP 302 with Cache-Control: no-store so destination edits take effect immediately
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { origin } = new URL(req.url);
  const ua = req.headers.get('user-agent') ?? '';
  const deviceType = detectDeviceType(ua);
  const browser = detectBrowser(ua);
  const country = extractCountry(req);

  const adminClient = getSupabaseAdminClient();
  if (adminClient) {
    const { data, error } = await adminClient
      .from('dynamic_qrs')
      .select('id, target_url, is_active, scan_count')
      .eq('slug', slug)
      .single();

    if (!error && data) {
      if (!data.is_active) {
        return new NextResponse(
          'This Dynamic QR code is currently paused by its owner.',
          { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
        );
      }

      const now = new Date().toISOString();
      await adminClient
        .from('dynamic_qrs')
        .update({
          scan_count: (data.scan_count ?? 0) + 1,
          last_scanned_at: now,
        })
        .eq('id', data.id);

      const { error: scanInsertError } = await adminClient
        .from('dynamic_qr_scans')
        .insert({
          qr_id: data.id,
          device_type: deviceType,
          browser,
          country,
          scanned_at: now,
        });

      if (scanInsertError) {
        appendLocalDynamicScan({
          qrId: data.id,
          deviceType,
          browser,
          country,
        });
      }

      const response = NextResponse.redirect(data.target_url, { status: 302 });
      response.headers.set('Cache-Control', 'no-store, max-age=0');
      return response;
    }
  }

  // Local fallback
  const localItem = findAndIncrementLocalDynamicQrBySlug(slug);
  if (localItem) {
    if (!localItem.isActive) {
      return new NextResponse(
        'This Dynamic QR code is currently paused by its owner.',
        { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }

    appendLocalDynamicScan({
      qrId: localItem.id,
      deviceType,
      browser,
      country,
    });

    const response = NextResponse.redirect(localItem.targetUrl, { status: 302 });
    response.headers.set('Cache-Control', 'no-store, max-age=0');
    return response;
  }

  return NextResponse.redirect(`${origin}/en`, { status: 302 });
}
