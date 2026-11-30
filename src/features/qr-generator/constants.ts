import type { DotType, CornerSquareType, CornerDotType } from 'qr-code-styling';
import type { FrameStyle, QrFormState, QrStyleConfig } from './types';
export { LOGO_CATEGORY_GROUPS, PRESET_LOGO_DATA_URLS } from './logos';

export const DEFAULT_QR_FALLBACK_URL = 'https://scanme-qr.vercel.app';

export const INITIAL_FORM_STATE: QrFormState = {
  url: {
    url: '',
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
  prank: {
    target: '',
    type: 'url',
    gameId: 'blind-timer',
    title: '',
    randomCount: 3,
    randomDifficulty: 'all',
    customGames: [],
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
  frameSubtitle: '',
  frameColor: '#09090b',
  frameTextColor: '#ffffff',
  frameAccentColor: '#ffffff',
  frameRadius: 20,
  frameBorderWidth: 4,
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

export const FRAME_STYLE_OPTIONS: FrameStyle[] = [
  'none',
  'bottom',
  'top',
  'card',
  'badge-top',
  'polaroid',
  'phone',
  'ticket',
  'double',
];

export const FRAME_TEXT_PRESETS = [
  'SCAN ME',
  'FREE WI-FI',
  'DIGITAL MENU',
  'SCAN TO PAY',
  'FOLLOW US',
  'REVIEW US',
  'GET COUPON',
];
