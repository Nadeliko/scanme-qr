import { buildPrankPlayUrl } from '@/features/prank-lock/codec';
import { buildPromptPayPayload } from '@/features/promptpay/promptpay';
import type {
  EmailPayloadInput,
  QrContentType,
  QrFormState,
  TextPayloadInput,
  UrlPayloadInput,
  VCardPayloadInput,
  WhatsAppPayloadInput,
  WifiPayloadInput,
} from '../types';

/**
 * Escapes special characters in Wi-Fi QR payloads per ZXing specification.
 */
function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildUrlPayload(input: UrlPayloadInput): string {
  const trimmed = input.url.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function buildWifiPayload(input: WifiPayloadInput): string {
  const ssid = input.ssid.trim();
  if (!ssid) return '';

  const auth = input.encryption;
  const escapedSsid = escapeWifiField(ssid);
  const passPart =
    auth === 'nopass' ? '' : `P:${escapeWifiField(input.password)};`;
  const hiddenPart = input.hidden ? 'H:true;' : '';

  return `WIFI:S:${escapedSsid};T:${auth};${passPart}${hiddenPart};`;
}

export function buildVCardPayload(input: VCardPayloadInput): string {
  const hasAny =
    input.firstName.trim() ||
    input.lastName.trim() ||
    input.phone.trim() ||
    input.email.trim() ||
    input.organization.trim() ||
    input.title.trim() ||
    input.website.trim();

  if (!hasAny) return '';

  const first = input.firstName.trim();
  const last = input.lastName.trim();
  const fullName = [first, last].filter(Boolean).join(' ') || input.organization.trim();

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${last};${first};;;`,
    `FN:${fullName}`,
  ];

  if (input.organization.trim()) {
    lines.push(`ORG:${input.organization.trim()}`);
  }
  if (input.title.trim()) {
    lines.push(`TITLE:${input.title.trim()}`);
  }
  if (input.phone.trim()) {
    lines.push(`TEL;TYPE=CELL:${input.phone.trim()}`);
  }
  if (input.email.trim()) {
    lines.push(`EMAIL:${input.email.trim()}`);
  }
  if (input.website.trim()) {
    lines.push(`URL:${buildUrlPayload({ url: input.website })}`);
  }

  lines.push('END:VCARD');
  return lines.join('\n');
}

export function buildTextPayload(input: TextPayloadInput): string {
  return input.text.trim();
}

export function buildEmailPayload(input: EmailPayloadInput): string {
  const to = input.to.trim();
  if (!to) return '';

  const params = new URLSearchParams();
  if (input.subject.trim()) params.set('subject', input.subject.trim());
  if (input.body.trim()) params.set('body', input.body.trim());

  const query = params.toString();
  return query ? `mailto:${to}?${query}` : `mailto:${to}`;
}

export function buildWhatsAppPayload(input: WhatsAppPayloadInput): string {
  const digits = input.phone.replace(/\D/g, '');
  if (!digits) return '';

  const message = input.message.trim();
  if (message) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${digits}`;
}

export function buildQrPayload(
  type: QrContentType,
  state: QrFormState,
  origin = 'https://scanme-qr.vercel.app',
  locale = 'en'
): string {
  switch (type) {
    case 'url':
      return buildUrlPayload(state.url);
    case 'wifi':
      return buildWifiPayload(state.wifi);
    case 'vcard':
      return buildVCardPayload(state.vcard);
    case 'text':
      return buildTextPayload(state.text);
    case 'email':
      return buildEmailPayload(state.email);
    case 'whatsapp':
      return buildWhatsAppPayload(state.whatsapp);
    case 'promptpay':
      return buildPromptPayPayload(state.promptpay.target, state.promptpay.amount).payload;
    case 'prank':
      return buildPrankPlayUrl(
        {
          target: state.prank.target,
          type: state.prank.type,
          gameId: state.prank.gameId,
          title: state.prank.title,
          count: state.prank.randomCount,
          difficulty: state.prank.randomDifficulty,
          customGames: state.prank.customGames,
        },
        origin,
        locale
      );
  }
}
