import { decodePrankPayload } from '@/features/prank-lock/codec';
import { INITIAL_FORM_STATE } from '../constants';
import type { QrContentType, QrFormState, WifiEncryption } from '../types';

export const RESTORE_QR_STORAGE_KEY = 'scanqr_restore_item';

function unescapeWifi(value: string): string {
  return value.replace(/\\([\\;,:"])/g, '$1');
}

function parsePromptPayAmount(raw: string): string {
  let idx = 0;
  while (idx + 4 <= raw.length) {
    const tag = raw.slice(idx, idx + 2);
    const len = Number.parseInt(raw.slice(idx + 2, idx + 4), 10);
    if (Number.isNaN(len) || idx + 4 + len > raw.length) break;
    const val = raw.slice(idx + 4, idx + 4 + len);
    if (tag === '54') return val;
    idx += 4 + len;
  }
  return '';
}

function parsePromptPayTarget(raw: string): string {
  // Merchant account info tag 29 contains subtags 01 (phone), 02 (national ID), 03 (e-wallet)
  let idx = 0;
  while (idx + 4 <= raw.length) {
    const tag = raw.slice(idx, idx + 2);
    const len = Number.parseInt(raw.slice(idx + 2, idx + 4), 10);
    if (Number.isNaN(len) || idx + 4 + len > raw.length) break;
    const val = raw.slice(idx + 4, idx + 4 + len);
    if (tag === '29') {
      let sub = 0;
      while (sub + 4 <= val.length) {
        const subTag = val.slice(sub, sub + 2);
        const subLen = Number.parseInt(val.slice(sub + 2, sub + 4), 10);
        if (Number.isNaN(subLen) || sub + 4 + subLen > val.length) break;
        const subVal = val.slice(sub + 4, sub + 4 + subLen);
        if (subTag === '01' && subVal.startsWith('0066')) {
          return `0${subVal.slice(4)}`;
        }
        if (subTag === '02' || subTag === '03') {
          return subVal;
        }
        sub += 4 + subLen;
      }
    }
    idx += 4 + len;
  }
  return '';
}

/**
 * Reconstructs QrFormState from a saved QR's type and raw payload so clicking
 * "Open in Generator" pre-fills all form inputs accurately.
 */
export function hydrateFormFromSavedQr(
  type: QrContentType,
  payload: string
): QrFormState {
  const base: QrFormState = structuredClone(INITIAL_FORM_STATE);

  switch (type) {
    case 'url':
      base.url = { url: payload };
      return base;

    case 'text':
      base.text = { text: payload };
      return base;

    case 'wifi': {
      const body = payload.startsWith('WIFI:') ? payload.slice(5) : payload;
      const tokens = body.split(/(?<!\\);/);
      let ssid = '';
      let password = '';
      let encryption: WifiEncryption = 'WPA';
      let hidden = false;
      for (const token of tokens) {
        if (token.startsWith('S:')) ssid = unescapeWifi(token.slice(2));
        else if (token.startsWith('P:')) password = unescapeWifi(token.slice(2));
        else if (token.startsWith('T:')) {
          const enc = token.slice(2);
          if (enc === 'WPA' || enc === 'WEP' || enc === 'nopass') {
            encryption = enc;
          }
        } else if (token.startsWith('H:')) {
          hidden = token.slice(2).toLowerCase() === 'true';
        }
      }
      base.wifi = { ssid, password, encryption, hidden };
      return base;
    }

    case 'email': {
      const withoutScheme = payload.toLowerCase().startsWith('mailto:')
        ? payload.slice(7)
        : payload;
      const [to, query = ''] = withoutScheme.split('?');
      const params = new URLSearchParams(query);
      base.email = {
        to: decodeURIComponent(to),
        subject: params.get('subject') ?? '',
        body: params.get('body') ?? '',
      };
      return base;
    }

    case 'whatsapp': {
      try {
        const parsed = new URL(payload);
        const phone = parsed.pathname.replace(/\D/g, '');
        const message = parsed.searchParams.get('text') ?? '';
        base.whatsapp = { phone: phone ? `+${phone}` : '', message };
      } catch {
        base.whatsapp = { phone: payload, message: '' };
      }
      return base;
    }

    case 'vcard': {
      const lines = payload.split(/\r?\n/);
      let firstName = '';
      let lastName = '';
      let phone = '';
      let email = '';
      let organization = '';
      let title = '';
      let website = '';
      for (const line of lines) {
        if (line.startsWith('N:')) {
          const [last = '', first = ''] = line.slice(2).split(';');
          lastName = last.trim();
          firstName = first.trim();
        } else if (line.startsWith('ORG:')) organization = line.slice(4).trim();
        else if (line.startsWith('TITLE:')) title = line.slice(6).trim();
        else if (line.startsWith('URL:')) website = line.slice(4).trim();
        else if (/^TEL[;:]/i.test(line)) {
          const idx = line.indexOf(':');
          if (idx !== -1 && !phone) phone = line.slice(idx + 1).trim();
        } else if (/^EMAIL[;:]/i.test(line)) {
          const idx = line.indexOf(':');
          if (idx !== -1 && !email) email = line.slice(idx + 1).trim();
        }
      }
      base.vcard = {
        firstName,
        lastName,
        phone,
        email,
        organization,
        title,
        website,
      };
      return base;
    }

    case 'promptpay': {
      base.promptpay = {
        target: parsePromptPayTarget(payload),
        amount: parsePromptPayAmount(payload),
      };
      return base;
    }

    case 'prank': {
      try {
        const parsedUrl = new URL(payload);
        const encoded = parsedUrl.searchParams.get('d') ?? '';
        const decoded = decodePrankPayload(encoded);
        if (decoded) {
          base.prank = {
            target: decoded.target,
            type: decoded.type,
            gameId: decoded.gameId,
            title: decoded.title ?? '',
            randomCount: decoded.count ?? 3,
            randomDifficulty: decoded.difficulty ?? 'all',
            customGames: decoded.customGames ?? [],
          };
        }
      } catch {
        // Ignore malformed prank URL
      }
      return base;
    }
  }
}
