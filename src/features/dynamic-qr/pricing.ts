export interface LocalizedPremiumPrice {
  countryCode: string | null;
  currency: string;
  amount: number;
  formatted: string;
  isFixedThb: boolean;
  baseUsd: number;
}

const BASE_ANNUAL_USD = 12;
const FIXED_ANNUAL_THB = 360;

const EUROZONE_COUNTRIES = new Set([
  'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
]);

const COUNTRY_TO_CURRENCY: Record<string, string> = {
  TH: 'THB',
  US: 'USD',
  GB: 'GBP',
  JP: 'JPY',
  KR: 'KRW',
  SG: 'SGD',
  MY: 'MYR',
  VN: 'VND',
  ID: 'IDR',
  PH: 'PHP',
  TW: 'TWD',
  HK: 'HKD',
  CN: 'CNY',
  AU: 'AUD',
  NZ: 'NZD',
  CA: 'CAD',
  IN: 'INR',
  CH: 'CHF',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  AE: 'AED',
  BR: 'BRL',
  MX: 'MXN',
  LA: 'LAK',
};

// Built-in fallback rates (per 1 USD) when live FX API is unavailable
const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 152,
  KRW: 1380,
  SGD: 1.34,
  MYR: 4.45,
  VND: 25400,
  IDR: 15900,
  PHP: 58,
  TWD: 32.5,
  HKD: 7.8,
  CNY: 7.25,
  AUD: 1.54,
  NZD: 1.68,
  CAD: 1.39,
  INR: 84,
  CHF: 0.88,
  SEK: 10.8,
  NOK: 11.0,
  DKK: 6.9,
  AED: 3.67,
  BRL: 5.8,
  MXN: 20.2,
  LAK: 22000,
};

const ZERO_DECIMAL_CURRENCIES = new Set([
  'JPY',
  'KRW',
  'VND',
  'IDR',
  'TWD',
  'INR',
  'SEK',
  'NOK',
  'DKK',
  'LAK',
  'THB',
]);

export function resolveCurrencyForCountry(countryCode: string | null): string {
  if (!countryCode) return 'USD';
  const upper = countryCode.toUpperCase();
  if (EUROZONE_COUNTRIES.has(upper)) return 'EUR';
  return COUNTRY_TO_CURRENCY[upper] ?? 'USD';
}

function roundFriendlyAmount(raw: number, currency: string): number {
  if (currency === 'VND' || currency === 'IDR' || currency === 'LAK') {
    return Math.round(raw / 1000) * 1000;
  }
  if (currency === 'KRW') {
    return Math.round(raw / 100) * 100;
  }
  if (currency === 'JPY') {
    return Math.round(raw / 10) * 10;
  }
  if (ZERO_DECIMAL_CURRENCIES.has(currency) || raw >= 20) {
    return Math.round(raw);
  }
  return Math.round(raw * 100) / 100;
}

export function formatCurrencyAmount(amount: number, currency: string): string {
  const isWhole = Number.isInteger(amount);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-US')}`;
  }
}

export function computeLocalizedPremiumPrice(
  countryCode: string | null,
  liveRates?: Record<string, number> | null
): LocalizedPremiumPrice {
  const normalizedCountry = countryCode ? countryCode.toUpperCase() : null;

  // Thailand always uses fixed 360 THB/year (not converted from USD)
  if (normalizedCountry === 'TH') {
    return {
      countryCode: 'TH',
      currency: 'THB',
      amount: FIXED_ANNUAL_THB,
      formatted: `฿${FIXED_ANNUAL_THB.toLocaleString('en-US')}`,
      isFixedThb: true,
      baseUsd: BASE_ANNUAL_USD,
    };
  }

  const currency = resolveCurrencyForCountry(normalizedCountry);
  if (currency === 'USD') {
    return {
      countryCode: normalizedCountry,
      currency: 'USD',
      amount: BASE_ANNUAL_USD,
      formatted: `$${BASE_ANNUAL_USD}`,
      isFixedThb: false,
      baseUsd: BASE_ANNUAL_USD,
    };
  }

  const rate =
    (liveRates && typeof liveRates[currency] === 'number'
      ? liveRates[currency]
      : FALLBACK_USD_RATES[currency]) ?? 1;

  const amount = roundFriendlyAmount(BASE_ANNUAL_USD * rate, currency);
  return {
    countryCode: normalizedCountry,
    currency,
    amount,
    formatted: formatCurrencyAmount(amount, currency),
    isFixedThb: false,
    baseUsd: BASE_ANNUAL_USD,
  };
}
