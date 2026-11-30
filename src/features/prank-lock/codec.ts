import {
  CONCRETE_PRANK_GAMES,
  type PrankGameId,
  type PrankPayload,
  type PrankTargetType,
} from './types';

interface CompactPrankWire {
  /** target URL or secret message */
  t: string;
  /** kind: 'u' = url, 'm' = text message */
  k: 'u' | 'm';
  /** gameId */
  g: PrankGameId;
  /** optional custom hint / title */
  h?: string;
}

const VALID_GAMES = new Set<string>([
  ...CONCRETE_PRANK_GAMES,
  'random',
  'gauntlet',
  'all-games',
]);

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);

  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function normalizePrankUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function encodePrankPayload(payload: PrankPayload): string {
  const trimmedTarget = payload.target.trim();
  const normalizedTarget =
    payload.type === 'url' ? normalizePrankUrl(trimmedTarget) : trimmedTarget;

  const wire: CompactPrankWire = {
    t: normalizedTarget,
    k: payload.type === 'url' ? 'u' : 'm',
    g: payload.gameId,
  };

  const trimmedTitle = payload.title?.trim();
  if (trimmedTitle) {
    wire.h = trimmedTitle;
  }

  const json = JSON.stringify(wire);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodePrankPayload(encoded: string): PrankPayload | null {
  if (!encoded || encoded.length > 4096) return null;
  try {
    const bytes = base64UrlToBytes(encoded.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<CompactPrankWire>;

    if (typeof parsed.t !== 'string' || !parsed.t.trim()) return null;
    const type: PrankTargetType = parsed.k === 'm' ? 'text' : 'url';
    const gameId: PrankGameId =
      typeof parsed.g === 'string' && VALID_GAMES.has(parsed.g)
        ? (parsed.g as PrankGameId)
        : 'blind-timer';

    return {
      target: parsed.t.trim(),
      type,
      gameId,
      title: typeof parsed.h === 'string' ? parsed.h.trim() : undefined,
    };
  } catch {
    return null;
  }
}

export function buildPrankPlayUrl(
  payload: PrankPayload,
  origin: string,
  locale: string
): string {
  if (!payload.target.trim()) return '';
  const encoded = encodePrankPayload(payload);
  const base = origin.replace(/\/+$/, '');
  const lang = locale === 'th' ? 'th' : 'en';
  return `${base}/${lang}/play?d=${encoded}`;
}
