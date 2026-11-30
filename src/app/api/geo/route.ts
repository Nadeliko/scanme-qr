import { NextRequest, NextResponse } from 'next/server';
import { computeLocalizedPremiumPrice } from '@/features/dynamic-qr/pricing';

const GEO_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'x-country-code',
  'x-appengine-country',
] as const;

let cachedUsdRates: Record<string, number> | null = null;
let cachedRatesExpiresAt = 0;

async function getUsdExchangeRates(): Promise<Record<string, number> | null> {
  const now = Date.now();
  if (cachedUsdRates && now < cachedRatesExpiresAt) {
    return cachedUsdRates;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
      };
      if (data.result === 'success' && data.rates) {
        cachedUsdRates = data.rates;
        cachedRatesExpiresAt = now + 12 * 60 * 60 * 1000; // 12 hours
        return cachedUsdRates;
      }
    }
  } catch {
    // Fall back silently to built-in FX rates table
  }

  return cachedUsdRates;
}

function readCountryFromHeaders(req: NextRequest): string | null {
  for (const header of GEO_HEADERS) {
    const value = req.headers.get(header)?.trim().toUpperCase();
    if (value && value !== 'XX' && value !== 'T1' && value.length === 2) {
      return value;
    }
  }
  return null;
}

async function buildGeoResponse(countryCode: string | null, source: string) {
  const isThaiIp = countryCode === 'TH';
  // Thailand uses fixed 360 THB/year (no FX lookup needed)
  const rates =
    !isThaiIp && countryCode && countryCode !== 'US'
      ? await getUsdExchangeRates()
      : null;

  const pricing = computeLocalizedPremiumPrice(countryCode, rates);

  return NextResponse.json({
    countryCode,
    isThaiIp,
    source,
    pricing,
  });
}

export async function GET(req: NextRequest) {
  // Optional env override for local QA testing (e.g. FORCE_COUNTRY_CODE=US or TH or JP)
  const forced = process.env.FORCE_COUNTRY_CODE?.trim().toUpperCase();
  if (forced && forced.length === 2) {
    return buildGeoResponse(forced, 'env');
  }

  // 1. Instant edge/CDN header detection in production
  const headerCountry = readCountryFromHeaders(req);
  if (headerCountry) {
    return buildGeoResponse(headerCountry, 'header');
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
      return buildGeoResponse(code, 'ip-lookup');
    }
  } catch {
    // Fail closed (default to USD $12/year & hide PromptPay) if lookup times out or offline
  }

  return buildGeoResponse(null, 'unknown');
}
