import { WORKSPACE_FONTS } from './types';

export type StickerIconId =
  | 'wifi'
  | 'coffee'
  | 'wallet'
  | 'social'
  | 'arrow'
  | 'sparkle'
  | 'scanme'
  | 'heart'
  | 'star'
  | 'pin'
  | 'phone'
  | 'gift'
  | 'utensils'
  | 'crown'
  | 'scan-corners'
  | 'scan-corners-sharp'
  | 'starburst'
  | 'speech-bubble'
  | 'ornament-divider'
  | 'blossom'
  | 'cloud-blob'
  | 'wave-curve'
  | 'megaphone'
  | 'thumbs-up'
  | 'badge-check'
  | 'ribbon-banner'
  | 'laurel-wreath'
  | 'dot-grid'
  | 'wavy-underline'
  | 'curved-pointer'
  | 'stamp-seal'
  | 'corner-flourish'
  | 'price-tag'
  | 'ticket-stub'
  | 'verified-shield'
  | 'sparkle-cluster'
  | 'geometric-arch'
  | 'qr-hand-scan'
  | 'leaf-branch'
  | 'confetti-burst';

export interface StickerIconDef {
  id: StickerIconId;
  defaultColor: string;
  buildSvg: (color: string) => string;
}

export const WORKSPACE_STICKERS: StickerIconDef[] = [
  {
    id: 'wifi',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <circle cx="32" cy="32" r="28" fill="${c}" opacity="0.1"/>
        <path d="M11 26 C22.5 15, 41.5 15, 53 26" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
        <path d="M18 34.5 C25.8 27, 38.2 27, 46 34.5" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
        <path d="M25 43 C29 39, 35 39, 39 43" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="32" cy="50.5" r="4.2" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'coffee',
    defaultColor: '#78350f',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M13 25 H43 V39 C43 46.5 37 51 29.5 51 H26.5 C19 51 13 46.5 13 39 Z" fill="${c}"/>
        <path d="M43 29 H49 C52.8 29 55 31.5 55 35 C55 38.5 52.8 41 49 41 H43" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M19 31 V38 C19 42 21.5 44.5 24 45.5" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.55"/>
        <rect x="9" y="54" width="38" height="4" rx="2" fill="${c}" opacity="0.85"/>
        <path d="M22 19 C20 15.5 24 13.5 22 10" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        <path d="M30 19 C28 15 32 13 30 9" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        <path d="M37 19 C35.5 16 39 14.5 37 11.5" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round" opacity="0.75"/>
      </svg>`,
  },
  {
    id: 'utensils',
    defaultColor: '#9a3412',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <circle cx="32" cy="32" r="28" fill="${c}" opacity="0.1"/>
        <path d="M20 13 V26 C20 30.5 23.5 33 23.5 33 V51" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="15" y1="13" x2="15" y2="24" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="25" y1="13" x2="25" y2="24" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M41 13 C47.5 13 49 21 49 28.5 C49 33 45.5 35.5 42.5 35.5 V51" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
        <path d="M41 13 V35" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'wallet',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="8" y="16" width="46" height="34" rx="9" fill="${c}"/>
        <path d="M14 16 V13 C14 10.5 16 9 19 9 H45 C47.5 9 49 11 49 13 V16" fill="none" stroke="${c}" stroke-width="3.5"/>
        <rect x="36" y="27" width="20" height="12" rx="6" fill="#ffffff" stroke="${c}" stroke-width="3"/>
        <circle cx="43" cy="33" r="2.6" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'social',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <line x1="21" y1="29" x2="43" y2="18" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="21" y1="35" x2="43" y2="46" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="47" cy="16" r="8.5" fill="${c}"/>
        <circle cx="17" cy="32" r="8.5" fill="${c}"/>
        <circle cx="47" cy="48" r="8.5" fill="${c}"/>
        <circle cx="47" cy="16" r="3" fill="#ffffff" opacity="0.5"/>
        <circle cx="17" cy="32" r="3" fill="#ffffff" opacity="0.5"/>
        <circle cx="47" cy="48" r="3" fill="#ffffff" opacity="0.5"/>
      </svg>`,
  },
  {
    id: 'arrow',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M12 12 C12 36, 25 47, 50 47" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M39 36 L52 47 L39 58" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'sparkle',
    defaultColor: '#f59e0b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M30 6 C32 21, 39 28, 54 30 C39 32, 32 39, 30 54 C28 39, 21 32, 6 30 C21 28, 28 21, 30 6 Z" fill="${c}"/>
        <path d="M51 9 L53 15 L59 17 L53 19 L51 25 L49 19 L43 17 L49 15 Z" fill="${c}" opacity="0.75"/>
      </svg>`,
  },
  {
    id: 'heart',
    defaultColor: '#e11d48',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M32 55 C32 55 9 40.5 9 23 C9 14.5 15.5 9.5 23 9.5 C27.6 9.5 30.8 12.4 32 15.6 C33.2 12.4 36.4 9.5 41 9.5 C48.5 9.5 55 14.5 55 23 C55 40.5 32 55 32 55 Z" fill="${c}"/>
        <path d="M17 22 C17 17.5 20 15 24 15" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
      </svg>`,
  },
  {
    id: 'star',
    defaultColor: '#f59e0b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <polygon points="32,5 39.6,22.2 58.2,24.4 44.4,37 48.2,55.4 32,46 15.8,55.4 19.6,37 5.8,24.4 24.4,22.2" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="32,14 35.8,24.5 46.5,25.8 38.5,33 40.8,43.5 32,38.2 23.2,43.5 25.5,33 17.5,25.8 28.2,24.5" fill="#ffffff" opacity="0.22"/>
      </svg>`,
  },
  {
    id: 'pin',
    defaultColor: '#ea580c',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <ellipse cx="32" cy="57" rx="13" ry="3.5" fill="${c}" opacity="0.22"/>
        <path d="M32 7 C20 7 11.5 15.8 11.5 27 C11.5 41.5 32 55.5 32 55.5 C32 55.5 52.5 41.5 52.5 27 C52.5 15.8 44 7 32 7 Z" fill="${c}"/>
        <circle cx="32" cy="26.5" r="8" fill="#ffffff"/>
        <circle cx="32" cy="26.5" r="3.5" fill="${c}" opacity="0.35"/>
      </svg>`,
  },
  {
    id: 'phone',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="17" y="5" width="30" height="54" rx="7" fill="${c}"/>
        <rect x="20.5" y="10" width="23" height="44" rx="4" fill="#ffffff"/>
        <rect x="27" y="12.5" width="10" height="2.5" rx="1.25" fill="${c}"/>
        <path d="M25 27 V23 H29 M35 23 H39 V27 M39 37 V41 H35 M29 41 H25 V37" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'gift',
    defaultColor: '#ea580c',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="10" y="23" width="44" height="11" rx="3.5" fill="${c}"/>
        <rect x="14" y="34" width="36" height="22" rx="4.5" fill="${c}" opacity="0.22"/>
        <rect x="14" y="34" width="36" height="22" rx="4.5" fill="none" stroke="${c}" stroke-width="4"/>
        <rect x="29.5" y="23" width="5" height="33" fill="${c}"/>
        <path d="M32 23 C20.5 23 17 12.5 24.5 10.5 C29 9.5 32 16.5 32 23 Z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M32 23 C43.5 23 47 12.5 39.5 10.5 C35 9.5 32 16.5 32 23 Z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'crown',
    defaultColor: '#f59e0b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M9 45 L14 21 L25 32 L32 15 L39 32 L50 21 L55 45 Z" fill="${c}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="14" cy="18" r="3" fill="${c}"/>
        <circle cx="32" cy="12" r="3.5" fill="${c}"/>
        <circle cx="50" cy="18" r="3" fill="${c}"/>
        <rect x="10" y="49" width="44" height="6" rx="3" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'scanme',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 58" width="200" height="58">
        <rect x="3" y="3" width="194" height="52" rx="26" fill="${c}"/>
        <path d="M22 22 V16 H28 M22 36 V42 H28" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" opacity="0.8"/>
        <path d="M178 22 V16 H172 M178 36 V42 H172" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" opacity="0.8"/>
        <text x="100" y="36" text-anchor="middle" font-family="Prompt, Inter, sans-serif" font-size="21" font-weight="800" letter-spacing="2.5" fill="#ffffff">SCAN ME</text>
      </svg>`,
  },
  {
    id: 'scan-corners',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
        <path d="M12 48 V24 C12 17 17 12 24 12 H48" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <path d="M112 12 H136 C143 12 148 17 148 24 V48" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <path d="M148 112 V136 C148 143 143 148 136 148 H112" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <path d="M48 148 H24 C17 148 12 143 12 136 V112" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'scan-corners-sharp',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
        <path d="M10 46 V10 H46" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="square"/>
        <path d="M114 10 H150 V46" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="square"/>
        <path d="M150 114 V150 H114" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="square"/>
        <path d="M46 150 H10 V114" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="square"/>
      </svg>`,
  },
  {
    id: 'starburst',
    defaultColor: '#1e3a8a',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
        <polygon points="60,4 69,16 84,10 87,25 103,26 100,41 114,49 105,62 115,75 101,83 104,98 89,99 84,113 70,107 60,118 50,107 36,113 31,99 16,98 19,83 5,75 15,62 6,49 20,41 17,26 33,25 36,10 51,16" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'speech-bubble',
    defaultColor: '#fffbeb',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" width="160" height="110">
        <path d="M28 16 H132 C145 16 154 26 154 40 V68 C154 82 145 92 132 92 H52 L22 104 L30 92 H28 C15 92 6 82 6 68 V40 C6 26 15 16 28 16 Z" fill="${c}" stroke="#18181b" stroke-width="4" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'ornament-divider',
    defaultColor: '#3f3f46',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 32" width="220" height="32">
        <line x1="8" y1="16" x2="82" y2="16" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
        <polygon points="110,6 120,16 110,26 100,16" fill="none" stroke="${c}" stroke-width="2.2"/>
        <circle cx="92" cy="16" r="3" fill="${c}"/>
        <circle cx="128" cy="16" r="3" fill="${c}"/>
        <line x1="138" y1="16" x2="212" y2="16" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'blossom',
    defaultColor: '#fb7185',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <circle cx="32" cy="16" r="11" fill="${c}"/>
        <circle cx="47" cy="27" r="11" fill="${c}"/>
        <circle cx="41" cy="45" r="11" fill="${c}"/>
        <circle cx="23" cy="45" r="11" fill="${c}"/>
        <circle cx="17" cy="27" r="11" fill="${c}"/>
        <circle cx="32" cy="32" r="8" fill="#fef08a"/>
      </svg>`,
  },
  {
    id: 'cloud-blob',
    defaultColor: '#14532d',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">
        <path d="M55 24 C85 4 145 6 168 38 C192 70 184 106 168 122 C192 144 190 194 156 216 C122 238 66 236 36 210 C8 186 12 144 34 126 C8 102 14 48 55 24 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'wave-curve',
    defaultColor: '#e7d5d0',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 110" width="320" height="110">
        <path d="M0 36 Q160 -12 320 36 L320 110 L0 110 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'megaphone',
    defaultColor: '#1d4ed8',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M12 27 H24 L46 14 V50 L24 37 H12 C9 37 7 35 7 32 C7 29 9 27 12 27 Z" fill="${c}"/>
        <path d="M22 37 L27 52 C28 54 31 54 32 52 L30 39" fill="${c}"/>
        <path d="M52 24 C56 27 56 37 52 40" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'thumbs-up',
    defaultColor: '#f59e0b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="8" y="28" width="12" height="26" rx="4" fill="${c}"/>
        <path d="M24 28 L31 12 C33 8 39 9 39 15 V24 H50 C54 24 57 28 56 32 L52 49 C51 52 48 54 44 54 H24 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'badge-check',
    defaultColor: '#059669',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <circle cx="32" cy="32" r="26" fill="${c}"/>
        <path d="M20 33 L28 41 L45 23" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'ribbon-banner',
    defaultColor: '#ea580c',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 56" width="220" height="56">
        <polygon points="4,14 34,14 26,48 4,48 16,31" fill="${c}" opacity="0.82"/>
        <polygon points="216,14 186,14 194,48 216,48 204,31" fill="${c}" opacity="0.82"/>
        <rect x="24" y="6" width="172" height="40" rx="8" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'laurel-wreath',
    defaultColor: '#b45309',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
        <path d="M54 98 C24 90 14 62 22 34 C25 24 32 16 40 12" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M66 98 C96 90 106 62 98 34 C95 24 88 16 80 12" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="22" cy="54" rx="7" ry="4" transform="rotate(-30 22 54)" fill="${c}"/>
        <ellipse cx="24" cy="36" rx="7" ry="4" transform="rotate(-10 24 36)" fill="${c}"/>
        <ellipse cx="32" cy="72" rx="7" ry="4" transform="rotate(-50 32 72)" fill="${c}"/>
        <ellipse cx="98" cy="54" rx="7" ry="4" transform="rotate(30 98 54)" fill="${c}"/>
        <ellipse cx="96" cy="36" rx="7" ry="4" transform="rotate(10 96 36)" fill="${c}"/>
        <ellipse cx="88" cy="72" rx="7" ry="4" transform="rotate(50 88 72)" fill="${c}"/>
        <polygon points="60,12 63,20 71,20 65,25 67,33 60,28 53,33 55,25 49,20 57,20" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'dot-grid',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">
        <circle cx="14" cy="14" r="4.5" fill="${c}"/><circle cx="31" cy="14" r="4.5" fill="${c}"/><circle cx="49" cy="14" r="4.5" fill="${c}"/><circle cx="66" cy="14" r="4.5" fill="${c}"/>
        <circle cx="14" cy="31" r="4.5" fill="${c}"/><circle cx="31" cy="31" r="4.5" fill="${c}"/><circle cx="49" cy="31" r="4.5" fill="${c}"/><circle cx="66" cy="31" r="4.5" fill="${c}"/>
        <circle cx="14" cy="49" r="4.5" fill="${c}"/><circle cx="31" cy="49" r="4.5" fill="${c}"/><circle cx="49" cy="49" r="4.5" fill="${c}"/><circle cx="66" cy="49" r="4.5" fill="${c}"/>
        <circle cx="14" cy="66" r="4.5" fill="${c}"/><circle cx="31" cy="66" r="4.5" fill="${c}"/><circle cx="49" cy="66" r="4.5" fill="${c}"/><circle cx="66" cy="66" r="4.5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'wavy-underline',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 28" width="180" height="28">
        <path d="M8 16 Q24 4 40 16 T72 16 T104 16 T136 16 T172 16" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'curved-pointer',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
        <path d="M16 18 C48 16 66 36 56 52 C48 64 36 52 46 44 C56 36 74 50 74 78" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M62 68 L74 82 L86 68" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'stamp-seal',
    defaultColor: '#dc2626',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="44" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="6 4"/>
        <circle cx="50" cy="50" r="35" fill="none" stroke="${c}" stroke-width="2.5"/>
        <polygon points="50,24 55,39 71,39 58,48 63,63 50,54 37,63 42,48 29,39 45,39" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'corner-flourish',
    defaultColor: '#78350f',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84" width="84" height="84">
        <path d="M10 72 V22 C10 14 14 10 22 10 H72" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
        <path d="M22 60 V28 C22 24 24 22 28 22 H60" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="22" cy="22" r="4.5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'price-tag',
    defaultColor: '#ea580c',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 64" width="100" height="64">
        <path d="M10 14 H66 L90 32 L66 50 H10 C6 50 4 47 4 44 V20 C4 17 6 14 10 14 Z" fill="${c}"/>
        <circle cx="68" cy="32" r="5" fill="#ffffff"/>
      </svg>`,
  },
  {
    id: 'ticket-stub',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 68" width="140" height="68">
        <path d="M12 8 H128 C131 8 134 11 134 14 V24 C128 24 124 28 124 34 C124 40 128 44 134 44 V54 C134 57 131 60 128 60 H12 C9 60 6 57 6 54 V44 C12 44 16 40 16 34 C16 28 12 24 6 24 V14 C6 11 9 8 12 8 Z" fill="none" stroke="${c}" stroke-width="4"/>
        <line x1="42" y1="12" x2="42" y2="56" stroke="${c}" stroke-width="2.5" stroke-dasharray="5 5"/>
      </svg>`,
  },
  {
    id: 'verified-shield',
    defaultColor: '#059669',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M32 6 L54 14 V30 C54 45 44 54 32 58 C20 54 10 45 10 30 V14 Z" fill="${c}"/>
        <path d="M22 32 L29 39 L43 24" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'sparkle-cluster',
    defaultColor: '#f59e0b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">
        <path d="M32 8 L37 26 L55 31 L37 36 L32 54 L27 36 L9 31 L27 26 Z" fill="${c}"/>
        <path d="M60 44 L63 54 L73 57 L63 60 L60 70 L57 60 L47 57 L57 54 Z" fill="${c}"/>
        <path d="M62 12 L64 19 L71 21 L64 23 L62 30 L60 23 L53 21 L60 19 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'geometric-arch',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="120" height="80">
        <path d="M12 72 A48 48 0 0 1 108 72" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <path d="M28 72 A32 32 0 0 1 92 72" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity="0.65"/>
        <path d="M44 72 A16 16 0 0 1 76 72" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="0.38"/>
      </svg>`,
  },
  {
    id: 'qr-hand-scan',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="17" y="8" width="30" height="48" rx="6" fill="none" stroke="${c}" stroke-width="4"/>
        <path d="M24 24 V20 H28 M36 20 H40 V24 M40 36 V40 H36 M28 40 H24 V36" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        <line x1="22" y1="30" x2="42" y2="30" stroke="#f97316" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'leaf-branch',
    defaultColor: '#15803d',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">
        <path d="M16 66 C26 48 44 28 66 14" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M30 48 C20 42 20 30 32 30 C36 36 36 44 30 48 Z" fill="${c}"/>
        <path d="M46 32 C38 24 40 14 52 16 C54 24 52 30 46 32 Z" fill="${c}"/>
        <path d="M44 40 C54 38 62 46 56 54 C48 54 44 48 44 40 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'confetti-burst',
    defaultColor: '#f97316',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">
        <line x1="40" y1="10" x2="40" y2="24" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="18" y1="20" x2="28" y2="30" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="62" y1="20" x2="52" y2="30" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="14" cy="48" r="4.5" fill="${c}"/>
        <circle cx="66" cy="48" r="4.5" fill="${c}"/>
        <polygon points="40,34 45,46 57,46 47,53 51,65 40,58 29,65 33,53 23,46 35,46" fill="${c}"/>
      </svg>`,
  },
];

const CORE_GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Kanit:wght@400;600;700;800&family=Mali:wght@600;700&family=Playfair+Display:wght@700&family=Prompt:wght@400;600;700;800&family=Sarabun:wght@400;600;700&family=Sriracha&display=swap';

let coreFontsRequested = false;
let catalogFontsRequested = false;

/**
 * Ensures core Thai + English Google Fonts (Prompt, Kanit, Sarabun, Inter) are loaded
 * before rendering text onto the Fabric.js canvas.
 */
export async function ensureWorkspaceFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') return;

  if (
    !coreFontsRequested &&
    !document.querySelector('link[data-qreating-fonts="core"]')
  ) {
    coreFontsRequested = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CORE_GOOGLE_FONTS_HREF;
    link.setAttribute('data-qreating-fonts', 'core');
    document.head.appendChild(link);
  }

  try {
    await Promise.all([
      document.fonts.load('700 24px Prompt'),
      document.fonts.load('700 24px Kanit'),
      document.fonts.load('700 24px Sarabun'),
      document.fonts.load('700 24px Inter'),
    ]);
    await document.fonts.ready;
  } catch {
    // Graceful fallback if offline
  }
}

/**
 * Lazily injects the full 24-font Google Fonts stylesheet when the user opens the Font Picker,
 * so every font previews cleanly in its real typeface without slowing down initial page load.
 */
export function ensureAllCatalogFontsRequested(): void {
  if (typeof document === 'undefined') return;
  if (
    catalogFontsRequested ||
    document.querySelector('link[data-qreating-fonts="catalog"]')
  ) {
    return;
  }
  catalogFontsRequested = true;
  const families = WORKSPACE_FONTS.map((f) => `family=${f.googleQuery}`).join(
    '&'
  );
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  link.setAttribute('data-qreating-fonts', 'catalog');
  document.head.appendChild(link);
}

/**
 * Ensures a specific Google Font is downloaded and ready before Fabric.js redraws IText.
 */
export async function ensureFontLoaded(fontFamily: string): Promise<void> {
  if (typeof document === 'undefined') return;
  ensureAllCatalogFontsRequested();
  try {
    await Promise.all([
      document.fonts.load(`400 24px "${fontFamily}"`),
      document.fonts.load(`700 24px "${fontFamily}"`),
    ]);
  } catch {
    // Graceful fallback
  }
}
