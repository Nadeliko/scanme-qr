export type ParsedQrType =
  | 'url'
  | 'wifi'
  | 'promptpay'
  | 'vcard'
  | 'email'
  | 'whatsapp'
  | 'text';

export interface ParsedQrResult {
  type: ParsedQrType;
  raw: string;
  url?: string;
  wifi?: {
    ssid: string;
    password: string;
    security: string;
  };
  promptpay?: {
    amount: string | null;
  };
  vcard?: {
    name: string;
    phone: string;
    email: string;
    org: string;
  };
  email?: {
    to: string;
    subject: string;
    body: string;
  };
}

function unescapeWifi(value: string): string {
  return value.replace(/\\([\\;,:"])/g, '$1');
}

function parseWifi(raw: string): ParsedQrResult {
  const body = raw.slice(5); // strip "WIFI:"
  let ssid = '';
  let password = '';
  let security = 'WPA';

  // Split on unescaped semicolons
  const tokens = body.split(/(?<!\\);/);
  for (const token of tokens) {
    if (token.startsWith('S:')) ssid = unescapeWifi(token.slice(2));
    else if (token.startsWith('P:')) password = unescapeWifi(token.slice(2));
    else if (token.startsWith('T:')) security = token.slice(2) || 'Open';
  }

  return {
    type: 'wifi',
    raw,
    wifi: { ssid, password, security },
  };
}

/**
 * Parses top-level EMVCo TLV tags to extract PromptPay amount (Tag 54) when present.
 */
function parsePromptPayAmount(raw: string): string | null {
  let index = 0;
  while (index + 4 <= raw.length) {
    const tag = raw.slice(index, index + 2);
    const len = Number.parseInt(raw.slice(index + 2, index + 4), 10);
    if (Number.isNaN(len) || index + 4 + len > raw.length) break;
    const value = raw.slice(index + 4, index + 4 + len);
    if (tag === '54') {
      return value;
    }
    index += 4 + len;
  }
  return null;
}

function parseVCard(raw: string): ParsedQrResult {
  const lines = raw.split(/\r?\n/);
  let name = '';
  let phone = '';
  let email = '';
  let org = '';

  for (const line of lines) {
    if (line.startsWith('FN:')) name = line.slice(3).trim();
    else if (line.startsWith('ORG:')) org = line.slice(4).trim();
    else if (/^TEL[;:]/i.test(line)) {
      const idx = line.indexOf(':');
      if (idx !== -1 && !phone) phone = line.slice(idx + 1).trim();
    } else if (/^EMAIL[;:]/i.test(line)) {
      const idx = line.indexOf(':');
      if (idx !== -1 && !email) email = line.slice(idx + 1).trim();
    }
  }

  return {
    type: 'vcard',
    raw,
    vcard: { name, phone, email, org },
  };
}

function parseMailto(raw: string): ParsedQrResult {
  const withoutScheme = raw.slice(7);
  const [to, query = ''] = withoutScheme.split('?');
  const params = new URLSearchParams(query);
  return {
    type: 'email',
    raw,
    email: {
      to: decodeURIComponent(to),
      subject: params.get('subject') ?? '',
      body: params.get('body') ?? '',
    },
  };
}

export function parseQrResult(rawText: string): ParsedQrResult {
  const raw = rawText.trim();

  if (raw.startsWith('WIFI:')) {
    return parseWifi(raw);
  }

  if (raw.startsWith('000201') && raw.includes('A000000677010111')) {
    return {
      type: 'promptpay',
      raw,
      promptpay: {
        amount: parsePromptPayAmount(raw),
      },
    };
  }

  if (raw.toUpperCase().startsWith('BEGIN:VCARD')) {
    return parseVCard(raw);
  }

  if (raw.toLowerCase().startsWith('mailto:')) {
    return parseMailto(raw);
  }

  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(raw)) {
    return {
      type: 'whatsapp',
      raw,
      url: raw,
    };
  }

  if (/^https?:\/\/\S+$/i.test(raw)) {
    return {
      type: 'url',
      raw,
      url: raw,
    };
  }

  return {
    type: 'text',
    raw,
  };
}
