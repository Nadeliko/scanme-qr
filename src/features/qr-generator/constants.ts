import type { DotType, CornerSquareType, CornerDotType } from 'qr-code-styling';
import type { QrFormState, QrStyleConfig, PresetLogoId } from './types';

export const DEFAULT_QR_FALLBACK_URL = 'https://scanme-qr.vercel.app';

export const INITIAL_FORM_STATE: QrFormState = {
  url: {
    url: 'https://scanme-qr.vercel.app',
  },
  wifi: {
    ssid: '',
    password: '',
    encryption: 'WPA',
    hidden: false,
  },
  vcard: {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    organization: '',
    title: '',
    website: '',
  },
  text: {
    text: '',
  },
  email: {
    to: '',
    subject: '',
    body: '',
  },
  whatsapp: {
    phone: '',
    message: '',
  },
  promptpay: {
    target: '',
    amount: '',
  },
};

export const INITIAL_STYLE_CONFIG: QrStyleConfig = {
  colorMode: 'solid',
  foregroundColor: '#09090b',
  gradientStart: '#059669',
  gradientEnd: '#0f172a',
  gradientAngle: 135,
  backgroundColor: '#ffffff',
  dotType: 'rounded',
  cornerSquareType: 'extra-rounded',
  cornerDotType: 'dot',
  logoPreset: 'none',
  logoDataUrl: null,
  logoSize: 0.36,
  logoMargin: 6,
  logoHideDots: true,
  imageQrDataUrl: null,
  imageQrMode: 'halftone',
  imageQrStrength: 0.82,
  frameStyle: 'none',
  frameText: 'SCAN ME',
  frameColor: '#09090b',
  frameTextColor: '#ffffff',
};

export const DOT_STYLE_OPTIONS: DotType[] = [
  'square',
  'rounded',
  'dots',
  'classy',
  'classy-rounded',
  'extra-rounded',
];

export const CORNER_SQUARE_OPTIONS: CornerSquareType[] = [
  'square',
  'extra-rounded',
  'dot',
];

export const CORNER_DOT_OPTIONS: CornerDotType[] = ['square', 'dot'];

export const FRAME_TEXT_PRESETS = [
  'SCAN ME',
  'FREE WI-FI',
  'SCAN TO PAY',
  'MENU',
  'FOLLOW US',
];

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Self-contained crisp SVG preset icons (zero network dependencies, works in canvas/SVG/PDF export).
 */
export const PRESET_LOGO_DATA_URLS: Record<
  Exclude<PresetLogoId, 'none' | 'custom'>,
  string
> = {
  wifi: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#0f172a"/>
      <path d="M16 27c8.8-8.8 23.2-8.8 32 0" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M22.5 34.5c5.2-5.2 13.8-5.2 19 0" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="32" cy="43.5" r="3.5" fill="#10b981"/>
    </svg>`
  ),
  instagram: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="ig" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f58529"/>
          <stop offset="50%" stop-color="#dd2a7b"/>
          <stop offset="100%" stop-color="#515bd4"/>
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ig)"/>
      <rect x="17" y="17" width="30" height="30" rx="8" fill="none" stroke="#ffffff" stroke-width="3.5"/>
      <circle cx="32" cy="32" r="7.5" fill="none" stroke="#ffffff" stroke-width="3.5"/>
      <circle cx="41.5" cy="22.5" r="2.2" fill="#ffffff"/>
    </svg>`
  ),
  line: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#06c755"/>
      <path d="M32 16c-10.5 0-19 6.9-19 15.4 0 7.6 6.8 14 15.9 15.2.6.1 1.5.4 1.7 1 .2.5.1 1.3.1 1.8l-.3 1.7c-.1.5-.4 2 1.7 1.1 2.1-.9 11.4-6.7 15.5-11.5 2.9-3.1 3.4-6.1 3.4-9.3C51 22.9 42.5 16 32 16z" fill="#ffffff"/>
      <text x="32" y="35.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#06c755">LINE</text>
    </svg>`
  ),
  promptpay: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#113566"/>
      <rect x="8" y="8" width="48" height="48" rx="11" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
      <text x="32" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#ffffff">Prompt</text>
      <text x="32" y="44" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="#38bdf8">Pay</text>
    </svg>`
  ),
  facebook: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#1877F2"/>
      <path d="M35.5 52V35h5.7l.9-6.6h-6.6v-4.2c0-1.9.5-3.2 3.3-3.2h3.5v-5.9c-.6-.1-2.7-.3-5.1-.3-5.1 0-8.6 3.1-8.6 8.8v4.8h-5.7V35h5.7v17h6.9z" fill="#ffffff"/>
    </svg>`
  ),
  tiktok: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#09090b"/>
      <g transform="translate(12.5, 12.5) scale(1.55)">
        <path fill="#25F4EE" transform="translate(-0.9, -0.9)" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        <path fill="#FE2C55" transform="translate(0.9, 0.9)" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        <path fill="#ffffff" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
      </g>
    </svg>`
  ),
  youtube: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#FF0000"/>
      <polygon points="26,21 26,43 45,32" fill="#ffffff"/>
    </svg>`
  ),
  whatsapp: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#25D366"/>
      <g transform="translate(11, 11) scale(1.75)">
        <path fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linejoin="round" d="M12 2.5A9.5 9.5 0 0 0 3.7 16.6L2.5 21.5l5.1-1.2A9.5 9.5 0 1 0 12 2.5z"/>
        <path fill="#ffffff" d="M15.8 14.3c-.2.5-1 .9-1.4 1-.4.1-.8.1-1.3-.1-.3-.1-.7-.2-1.2-.4-2.1-.9-3.4-3-3.5-3.1-.1-.1-.8-1.1-.8-2.1s.5-1.5.7-1.7c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4.2.4.6 1.4.6 1.5.1.1.1.2 0 .4l-.3.4-.3.4c-.1.1-.2.2-.1.4.1.2.5.9 1.1 1.4.8.7 1.4.9 1.7 1 .2.1.3.1.4-.1l.6-.8c.1-.2.3-.2.5-.1.2.1 1.2.6 1.4.7.2.1.3.2.4.3.1.1.1.5-.1.9z"/>
      </g>
    </svg>`
  ),
};
