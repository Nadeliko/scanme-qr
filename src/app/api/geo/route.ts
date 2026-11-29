import { NextRequest, NextResponse } from 'next/server';

const GEO_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'x-country-code',
  'x-appengine-country',
] as const;

function readCountryFromHeaders(req: NextRequest): string | null {
  for (const header of GEO_HEADERS) {
    const value = req.headers.get(header)?.trim().toUpperCase();
    if (value && value !== 'XX' && value !== 'T1' && value.length === 2) {
      return value;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  // Optional env override for local QA testing (e.g. FORCE_COUNTRY_CODE=US or TH)
  const forced = process.env.FORCE_COUNTRY_CODE?.trim().toUpperCase();
  if (forced && forced.length === 2) {
    return NextResponse.json({
      countryCode: forced,
      isThaiIp: forced === 'TH',
      source: 'env',
    });
  }

  // 1. Instant edge/CDN header detection in production (Cloudflare / Vercel / etc.)
  const headerCountry = readCountryFromHeaders(req);
  if (headerCountry) {
    return NextResponse.json({
      countryCode: headerCountry,
      isThaiIp: headerCountry === 'TH',
      source: 'header',
    });
  }

  // 2. Fallback IP lookup (useful for local development or self-hosted Node without CDN headers)
  try {
    const forwardedFor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const isPrivateIp =
      !forwardedFor ||
      forwardedFor === '::1' ||
      forwardedFor.startsWith('127.') ||
      forwardedFor.startsWith('10.') ||
      forwardedFor.startsWith('192.168.');

    const lookupUrl = isPrivateIp
      ? 'https://ipwho.is/?fields=success,country_code'
      : `https://ipwho.is/${encodeURIComponent(forwardedFor)}?fields=success,country_code`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(lookupUrl, {
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        country_code?: string;
      };
      const code = data.success ? data.country_code?.toUpperCase() ?? null : null;
      return NextResponse.json({
        countryCode: code,
        isThaiIp: code === 'TH',
        source: 'ip-lookup',
      });
    }
  } catch {
    // Fail closed (hide PromptPay) if lookup times out or offline
  }

  return NextResponse.json({
    countryCode: null,
    isThaiIp: false,
    source: 'unknown',
  });
}
