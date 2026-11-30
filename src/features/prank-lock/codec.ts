import {
  CONCRETE_PRANK_GAMES,
  type ConcretePrankGameId,
  type PrankDifficultyFilter,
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
  /** optional random game count */
  n?: number;
  /** optional difficulty filter */
  df?: PrankDifficultyFilter;
  /** optional explicit game list for custom mode */
  ls?: ConcretePrankGameId[];
}

const VALID_CONCRETE = new Set<string>(CONCRETE_PRANK_GAMES);
const VALID_GAMES = new Set<string>([
  ...CONCRETE_PRANK_GAMES,
  'random',
  'gauntlet',
  'all-games',
  'custom',
]);
const VALID_DIFFS = new Set<string>(['all', 'easy', 'medium', 'hard']);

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

  if (payload.gameId === 'random') {
    if (typeof payload.count === 'number' && payload.count >= 1) {
      wire.n = Math.min(CONCRETE_PRANK_GAMES.length, Math.max(1, Math.round(payload.count)));
    }
    if (payload.difficulty && payload.difficulty !== 'all') {
      wire.df = payload.difficulty;
    }
  }

  if (
    payload.gameId === 'custom' &&
    Array.isArray(payload.customGames) &&
    payload.customGames.length > 0
  ) {
    wire.ls = payload.customGames.filter((id) => VALID_CONCRETE.has(id));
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

    const count =
      typeof parsed.n === 'number' && Number.isFinite(parsed.n)
        ? Math.min(CONCRETE_PRANK_GAMES.length, Math.max(1, Math.round(parsed.n)))
        : undefined;

    const difficulty: PrankDifficultyFilter | undefined =
      typeof parsed.df === 'string' && VALID_DIFFS.has(parsed.df)
        ? (parsed.df as PrankDifficultyFilter)
        : undefined;

    const customGames = Array.isArray(parsed.ls)
      ? (parsed.ls.filter((id) => typeof id === 'string' && VALID_CONCRETE.has(id)) as ConcretePrankGameId[])
      : undefined;

    return {
      target: parsed.t.trim(),
      type,
      gameId,
      title: typeof parsed.h === 'string' ? parsed.h.trim() : undefined,
      count,
      difficulty,
      customGames,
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
