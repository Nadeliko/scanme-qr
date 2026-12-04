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
  | 'confetti-burst'
  // Thai Heritage (ชุดไทย) Modular Assets (17)
  | 'frame-yomum-12'
  | 'frame-arch-thai'
  | 'frame-pracha-corner'
  | 'frame-chamfer-silk'
  | 'corner-kanok-minimal'
  | 'corner-krajang'
  | 'divider-lukkaew'
  | 'divider-pikul-row'
  | 'border-khit-weave'
  | 'icon-lotus-line'
  | 'icon-chada-minimal'
  | 'icon-pikul'
  | 'icon-prachayam'
  | 'sticker-sabai-drape'
  | 'badge-thai-heritage'
  | 'pattern-khit-grid'
  | 'pattern-silk-weave';

export interface StickerIconDef {
  id: StickerIconId;
  defaultColor: string;
  collection?: 'thai';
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
  // =========================================================================
  // THAI HERITAGE (ชุดไทย) MODULAR SVG ASSET PACK (17) — Authentic Lai Thai
  // =========================================================================
  {
    id: 'frame-yomum-12',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" width="320" height="440"><path d="M40 12 H280 V20 H292 V32 H300 V44 H308 V396 H300 V408 H292 V420 H280 V428 H40 V420 H28 V408 H20 V396 H12 V44 H20 V32 H28 V20 H40 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="miter"/><path d="M46 20 H274 V27 H285 V38 H292 V49 H299 V391 H292 V402 H285 V413 H274 V420 H46 V413 H35 V402 H28 V391 H21 V49 H28 V38 H35 V27 H46 Z" fill="none" stroke="${c}" stroke-width="1" opacity="0.82"/><path d="M51 27 H269 V33 H278 V42 H285 V53 H291 V387 H285 V398 H278 V407 H269 V413 H51 V407 H42 V398 H35 V387 H29 V53 H35 V42 H42 V33 H51 Z" fill="none" stroke="${c}" stroke-width="0.7" stroke-dasharray="2 3" opacity="0.6"/><g fill="${c}"><polygon points="160,3 165,12 160,18 155,12"/><polygon points="160,437 165,428 160,422 155,428"/><polygon points="24,24 29,29 24,34 19,29"/><polygon points="296,24 301,29 296,34 291,29"/><polygon points="24,416 29,411 24,406 19,411"/><polygon points="296,416 301,411 296,406 291,411"/></g></svg>`,
  },
  {
    id: 'frame-arch-thai',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" width="320" height="440"><path d="M160 12 C154 28 140 38 118 46 C86 58 58 64 38 82 C24 95 18 114 18 140 V420 H302 V140 C302 114 296 95 282 82 C262 64 234 58 202 46 C180 38 166 28 160 12 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M160 25 C154 39 141 48 121 55 C91 66 66 72 48 88 C35 100 28 117 28 142 V410 H292 V142 C292 117 285 100 272 88 C254 72 229 66 199 55 C179 48 166 39 160 25 Z" fill="none" stroke="${c}" stroke-width="1" opacity="0.8"/><path d="M160 2 L164 14 L172 19 L163 23 L160 32 L157 23 L148 19 L156 14 Z" fill="${c}"/><path d="M18 420 L10 412 L18 404 M302 420 L310 412 L302 404" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="160" cy="415" r="3" fill="${c}"/></svg>`,
  },
  {
    id: 'frame-pracha-corner',
    defaultColor: '#c5a059',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" width="320" height="440"><rect x="20" y="20" width="280" height="400" rx="6" fill="none" stroke="${c}" stroke-width="1.8"/><rect x="28" y="28" width="264" height="384" rx="3" fill="none" stroke="${c}" stroke-width="0.9" opacity="0.72"/><g fill="${c}"><polygon points="24,6 28,18 40,24 28,30 24,42 20,30 8,24 20,18"/><polygon points="296,6 300,18 312,24 300,30 296,42 292,30 280,24 292,18"/><polygon points="24,398 28,410 40,416 28,422 24,434 20,422 8,416 20,410"/><polygon points="296,398 300,410 312,416 300,422 296,434 292,422 280,416 292,410"/></g><g fill="none" stroke="${c}" stroke-width="1.2"><circle cx="24" cy="24" r="3.5"/><circle cx="296" cy="24" r="3.5"/><circle cx="24" cy="416" r="3.5"/><circle cx="296" cy="416" r="3.5"/></g></svg>`,
  },
  {
    id: 'frame-chamfer-silk',
    defaultColor: '#24423a',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 440" width="320" height="440"><polygon points="40,14 280,14 306,40 306,400 280,426 40,426 14,400 14,40" fill="none" stroke="${c}" stroke-width="2"/><polygon points="45,22 275,22 298,45 298,395 275,418 45,418 22,395 22,45" fill="none" stroke="${c}" stroke-width="1" opacity="0.75"/><polygon points="49,29 271,29 291,49 291,391 271,411 49,411 29,391 29,49" fill="none" stroke="${c}" stroke-width="0.6" opacity="0.45"/><g fill="${c}"><polygon points="160,9 165,14 160,19 155,14"/><polygon points="160,421 165,426 160,431 155,426"/><circle cx="27" cy="27" r="2.2"/><circle cx="293" cy="27" r="2.2"/><circle cx="27" cy="413" r="2.2"/><circle cx="293" cy="413" r="2.2"/></g></svg>`,
  },
  {
    id: 'corner-kanok-minimal',
    defaultColor: '#e5c158',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><path d="M10 90 C10 56 12 30 22 18 C32 8 56 10 90 10" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M10 86 C18 74 22 58 20 44 C26 52 28 62 24 72" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M86 10 C74 18 58 22 44 20 C52 26 62 28 72 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 58 C22 40 28 28 58 18 C46 28 36 36 28 48 C38 42 48 36 60 28" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 14 C24 14 32 18 38 26 C26 24 18 28 14 38 C16 28 16 20 14 14 Z" fill="${c}" opacity="0.9"/><path d="M30 30 L42 34 L34 42 Z" fill="${c}" opacity="0.75"/></svg>`,
  },
  {
    id: 'corner-krajang',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><path d="M10 90 V10 H90" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="square"/><path d="M10 10 C28 10 38 18 46 46 C18 38 10 28 10 10 Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M14 14 C24 16 32 22 38 38 C22 32 16 24 14 14 Z" fill="${c}" opacity="0.85"/><path d="M40 10 C46 10 52 14 56 26 C48 22 42 18 40 10 Z" fill="${c}" opacity="0.8"/><path d="M60 10 C65 10 70 13 73 21 C66 18 62 15 60 10 Z" fill="${c}" opacity="0.65"/><path d="M10 40 C10 46 14 52 26 56 C22 48 18 42 10 40 Z" fill="${c}" opacity="0.8"/><path d="M10 60 C10 65 13 70 21 73 C18 66 15 62 10 60 Z" fill="${c}" opacity="0.65"/></svg>`,
  },
  {
    id: 'divider-lukkaew',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 28" width="260" height="28"><line x1="6" y1="14" x2="76" y2="14" stroke="${c}" stroke-width="1.2" opacity="0.85"/><line x1="20" y1="10" x2="68" y2="10" stroke="${c}" stroke-width="0.7" opacity="0.5"/><line x1="20" y1="18" x2="68" y2="18" stroke="${c}" stroke-width="0.7" opacity="0.5"/><circle cx="84" cy="14" r="2.2" fill="${c}"/><circle cx="94" cy="14" r="3" fill="${c}"/><path d="M102 14 C107 9 113 9 118 14 C113 19 107 19 102 14 Z" fill="${c}" opacity="0.85"/><polygon points="130,3 137,14 130,25 123,14" fill="none" stroke="${c}" stroke-width="1.6"/><polygon points="130,8 134,14 130,20 126,14" fill="${c}"/><path d="M142 14 C147 9 153 9 158 14 C153 19 147 19 142 14 Z" fill="${c}" opacity="0.85"/><circle cx="166" cy="14" r="3" fill="${c}"/><circle cx="176" cy="14" r="2.2" fill="${c}"/><line x1="184" y1="14" x2="254" y2="14" stroke="${c}" stroke-width="1.2" opacity="0.85"/><line x1="192" y1="10" x2="240" y2="10" stroke="${c}" stroke-width="0.7" opacity="0.5"/><line x1="192" y1="18" x2="240" y2="18" stroke="${c}" stroke-width="0.7" opacity="0.5"/></svg>`,
  },
  {
    id: 'divider-pikul-row',
    defaultColor: '#c5a059',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 32" width="260" height="32"><line x1="8" y1="16" x2="66" y2="16" stroke="${c}" stroke-width="1.2" opacity="0.75"/><path d="M66 16 Q76 8 86 16 Q96 24 106 16 Q118 6 130 16 Q142 26 154 16 Q164 8 174 16 Q184 24 194 16" fill="none" stroke="${c}" stroke-width="1" opacity="0.55"/><g fill="${c}"><polygon points="86,8 88,14 94,16 88,18 86,24 84,18 78,16 84,14"/><polygon points="130,4 133,12 142,16 133,20 130,28 127,20 118,16 127,12"/><polygon points="174,8 176,14 182,16 176,18 174,24 172,18 166,16 172,14"/></g><circle cx="108" cy="16" r="2.2" fill="${c}" opacity="0.75"/><circle cx="152" cy="16" r="2.2" fill="${c}" opacity="0.75"/><line x1="194" y1="16" x2="252" y2="16" stroke="${c}" stroke-width="1.2" opacity="0.75"/></svg>`,
  },
  {
    id: 'border-khit-weave',
    defaultColor: '#264653',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 38" width="320" height="38"><line x1="0" y1="2" x2="320" y2="2" stroke="${c}" stroke-width="2"/><line x1="0" y1="6" x2="320" y2="6" stroke="${c}" stroke-width="0.9" opacity="0.7"/><line x1="0" y1="32" x2="320" y2="32" stroke="${c}" stroke-width="0.9" opacity="0.7"/><line x1="0" y1="36" x2="320" y2="36" stroke="${c}" stroke-width="2"/><g fill="none" stroke="${c}" stroke-width="1.4"><path d="M20 9 H24 V12 H28 V16 H32 V22 H28 V26 H24 V29 H20 V26 H16 V22 H12 V16 H16 V12 H20 Z"/><path d="M60 9 H64 V12 H68 V16 H72 V22 H68 V26 H64 V29 H60 V26 H56 V22 H52 V16 H56 V12 H60 Z"/><path d="M100 9 H104 V12 H108 V16 H112 V22 H108 V26 H104 V29 H100 V26 H96 V22 H92 V16 H96 V12 H100 Z"/><path d="M140 9 H144 V12 H148 V16 H152 V22 H148 V26 H144 V29 H140 V26 H136 V22 H132 V16 H136 V12 H140 Z"/><path d="M180 9 H184 V12 H188 V16 H192 V22 H188 V26 H184 V29 H180 V26 H176 V22 H172 V16 H176 V12 H180 Z"/><path d="M220 9 H224 V12 H228 V16 H232 V22 H228 V26 H224 V29 H220 V26 H216 V22 H212 V16 H216 V12 H220 Z"/><path d="M260 9 H264 V12 H268 V16 H272 V22 H268 V26 H264 V29 H260 V26 H256 V22 H252 V16 H256 V12 H260 Z"/><path d="M300 9 H304 V12 H308 V16 H312 V22 H308 V26 H304 V29 H300 V26 H296 V22 H292 V16 H296 V12 H300 Z"/></g><g fill="${c}"><rect x="20" y="17" width="4" height="4"/><rect x="60" y="17" width="4" height="4"/><rect x="100" y="17" width="4" height="4"/><rect x="140" y="17" width="4" height="4"/><rect x="180" y="17" width="4" height="4"/><rect x="220" y="17" width="4" height="4"/><rect x="260" y="17" width="4" height="4"/><rect x="300" y="17" width="4" height="4"/><polygon points="42,13 46,19 42,25 38,19"/><polygon points="82,13 86,19 82,25 78,19"/><polygon points="122,13 126,19 122,25 118,19"/><polygon points="162,13 166,19 162,25 158,19"/><polygon points="202,13 206,19 202,25 198,19"/><polygon points="242,13 246,19 242,25 238,19"/><polygon points="282,13 286,19 282,25 278,19"/></g></svg>`,
  },
  {
    id: 'icon-lotus-line',
    defaultColor: '#d97742',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><path d="M40 10 C47 22 48 38 40 52 C32 38 33 22 40 10 Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M40 18 C43 27 43 38 40 48 C37 38 37 27 40 18 Z" fill="${c}" opacity="0.22"/><path d="M40 52 C27 45 20 31 23 19 C31 24 36 35 40 52 Z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/><path d="M40 52 C53 45 60 31 57 19 C49 24 44 35 40 52 Z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/><path d="M40 52 C23 51 12 42 10 31 C19 32 29 40 40 52 Z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M40 52 C57 51 68 42 70 31 C61 32 51 40 40 52 Z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M18 57 Q40 64 62 57" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M26 63 Q40 68 54 63" fill="none" stroke="${c}" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/></svg>`,
  },
  {
    id: 'icon-chada-minimal',
    defaultColor: '#e5c158',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" width="80" height="96"><path d="M40 4 L43 22 L47 28 L44 36 L50 42 L47 50 L54 57 L52 66 H28 L26 57 L33 50 L30 42 L36 36 L33 28 L37 22 Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M40 12 L42 26 L45 38 L48 52 L46 62 H34 L32 52 L35 38 L38 26 Z" fill="${c}" opacity="0.25"/><line x1="33" y1="36" x2="47" y2="36" stroke="${c}" stroke-width="1.4"/><line x1="30" y1="50" x2="50" y2="50" stroke="${c}" stroke-width="1.6"/><path d="M22 66 H58 L62 74 H18 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 70 H54" stroke="${c}" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M22 66 C16 68 13 76 16 84 C20 79 22 74 24 74" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M58 66 C64 68 67 76 64 84 C60 79 58 74 56 74" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="40" cy="70" r="2.6" fill="${c}"/></svg>`,
  },
  {
    id: 'icon-pikul',
    defaultColor: '#c5a059',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><g fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"><path d="M40 6 C44 18 44 26 40 34 C36 26 36 18 40 6 Z"/><path d="M40 74 C44 62 44 54 40 46 C36 54 36 62 40 74 Z"/><path d="M6 40 C18 36 26 36 34 40 C26 44 18 44 6 40 Z"/><path d="M74 40 C62 36 54 36 46 40 C54 44 62 44 74 40 Z"/><path d="M16 16 C27 21 32 27 36 36 C27 32 21 27 16 16 Z"/><path d="M64 64 C53 59 48 53 44 44 C53 48 59 53 64 64 Z"/><path d="M64 16 C59 27 53 32 44 36 C48 27 53 21 64 16 Z"/><path d="M16 64 C21 53 27 48 36 44 C32 53 27 59 16 64 Z"/></g><circle cx="40" cy="40" r="6.5" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="40" cy="40" r="3" fill="${c}"/></svg>`,
  },
  {
    id: 'icon-prachayam',
    defaultColor: '#dfc78c',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><path d="M40 6 C46 18 52 24 62 18 C56 28 62 34 74 40 C62 46 56 52 62 62 C52 56 46 62 40 74 C34 62 28 56 18 62 C24 52 18 46 6 40 C18 34 24 28 18 18 C28 24 34 18 40 6 Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><polygon points="40,18 49,31 62,40 49,49 40,62 31,49 18,40 31,31" fill="none" stroke="${c}" stroke-width="1.5"/><polygon points="40,26 45,35 54,40 45,45 40,54 35,45 26,40 35,35" fill="${c}"/><circle cx="40" cy="40" r="4" fill="#ffffff"/></svg>`,
  },
  {
    id: 'sticker-sabai-drape',
    defaultColor: '#c5a059',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><path d="M46 0 H200 V154 Z" fill="${c}" opacity="0.14"/><g stroke="${c}" fill="none"><line x1="56" y1="0" x2="200" y2="144" stroke-width="2.4"/><line x1="66" y1="0" x2="200" y2="134" stroke-width="1" opacity="0.8"/><line x1="78" y1="0" x2="200" y2="122" stroke-width="1.2" opacity="0.65"/><line x1="90" y1="0" x2="200" y2="110" stroke-width="1" opacity="0.55"/><line x1="102" y1="0" x2="200" y2="98" stroke-width="1.2" opacity="0.65"/><line x1="114" y1="0" x2="200" y2="86" stroke-width="1" opacity="0.55"/><line x1="126" y1="0" x2="200" y2="74" stroke-width="1.2" opacity="0.65"/><line x1="138" y1="0" x2="200" y2="62" stroke-width="1.8" opacity="0.85"/></g><g fill="${c}" opacity="0.85"><polygon points="62,14 68,14 68,20"/><polygon points="82,34 88,34 88,40"/><polygon points="102,54 108,54 108,60"/><polygon points="122,74 128,74 128,80"/><polygon points="142,94 148,94 148,100"/><polygon points="162,114 168,114 168,120"/><polygon points="182,134 188,134 188,140"/></g></svg>`,
  },
  {
    id: 'badge-thai-heritage',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><circle cx="64" cy="64" r="58" fill="none" stroke="${c}" stroke-width="2"/><circle cx="64" cy="64" r="52" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="3 3"/><circle cx="64" cy="64" r="44" fill="none" stroke="${c}" stroke-width="0.9" opacity="0.75"/><path d="M64 26 C68 36 72 40 80 44 C72 48 68 52 64 62 C60 52 56 48 48 44 C56 40 60 36 64 26 Z" fill="${c}"/><circle cx="64" cy="44" r="3" fill="#ffffff"/><text x="64" y="80" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" font-weight="800" letter-spacing="1.8" fill="${c}">THAI HERITAGE</text><text x="64" y="93" text-anchor="middle" font-family="Prompt, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1" fill="${c}">มรดกชุดไทย</text></svg>`,
  },
  {
    id: 'pattern-khit-grid',
    defaultColor: '#d4af37',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><g fill="none" stroke="${c}" stroke-width="0.9" opacity="0.2"><polygon points="40,8 72,40 40,72 8,40"/><polygon points="120,8 152,40 120,72 88,40"/><polygon points="200,8 232,40 200,72 168,40"/><polygon points="80,48 112,80 80,112 48,80"/><polygon points="160,48 192,80 160,112 128,80"/><polygon points="40,88 72,120 40,152 8,120"/><polygon points="120,88 152,120 120,152 88,120"/><polygon points="200,88 232,120 200,152 168,120"/><polygon points="80,128 112,160 80,192 48,160"/><polygon points="160,128 192,160 160,192 128,160"/><polygon points="40,168 72,200 40,232 8,200"/><polygon points="120,168 152,200 120,232 88,200"/><polygon points="200,168 232,200 200,232 168,200"/></g><g fill="${c}" opacity="0.16"><polygon points="40,34 46,40 40,46 34,40"/><polygon points="120,34 126,40 120,46 114,40"/><polygon points="200,34 206,40 200,46 194,40"/><polygon points="80,74 86,80 80,86 74,80"/><polygon points="160,74 166,80 160,86 154,80"/><polygon points="40,114 46,120 40,126 34,120"/><polygon points="120,114 126,120 120,126 114,120"/><polygon points="200,114 206,120 200,126 194,120"/><polygon points="80,154 86,160 80,166 74,160"/><polygon points="160,154 166,160 160,166 154,160"/><polygon points="40,194 46,200 40,206 34,200"/><polygon points="120,194 126,200 120,206 114,200"/><polygon points="200,194 206,200 200,206 194,200"/></g></svg>`,
  },
  {
    id: 'pattern-silk-weave',
    defaultColor: '#24423a',
    collection: 'thai',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><g stroke="${c}" opacity="0.15"><line x1="0" y1="14" x2="240" y2="14" stroke-width="0.9"/><line x1="0" y1="30" x2="240" y2="30" stroke-width="0.6" stroke-dasharray="12 6"/><line x1="0" y1="46" x2="240" y2="46" stroke-width="1"/><line x1="0" y1="62" x2="240" y2="62" stroke-width="0.6" stroke-dasharray="18 5"/><line x1="0" y1="78" x2="240" y2="78" stroke-width="0.9"/><line x1="0" y1="94" x2="240" y2="94" stroke-width="0.6" stroke-dasharray="10 8"/><line x1="0" y1="110" x2="240" y2="110" stroke-width="1"/><line x1="0" y1="126" x2="240" y2="126" stroke-width="0.6" stroke-dasharray="16 6"/><line x1="0" y1="142" x2="240" y2="142" stroke-width="0.9"/><line x1="0" y1="158" x2="240" y2="158" stroke-width="0.6" stroke-dasharray="14 6"/><line x1="0" y1="174" x2="240" y2="174" stroke-width="1"/><line x1="0" y1="190" x2="240" y2="190" stroke-width="0.6" stroke-dasharray="12 7"/><line x1="0" y1="206" x2="240" y2="206" stroke-width="0.9"/><line x1="0" y1="222" x2="240" y2="222" stroke-width="0.6" stroke-dasharray="16 5"/><line x1="30" y1="0" x2="30" y2="240" stroke-width="0.5" opacity="0.5"/><line x1="90" y1="0" x2="90" y2="240" stroke-width="0.5" opacity="0.5"/><line x1="150" y1="0" x2="150" y2="240" stroke-width="0.5" opacity="0.5"/><line x1="210" y1="0" x2="210" y2="240" stroke-width="0.5" opacity="0.5"/></g></svg>`,
  },
];

export interface ThaiImageOrnamentDef {
  id: string;
  src: string;
  nameTh: string;
  nameEn: string;
  defaultWidth: number;
  darkPreview?: boolean;
}

export const THAI_IMAGE_ORNAMENTS: ThaiImageOrnamentDef[] = [
  {
    id: 'kanok-frame-gold',
    src: '/assets/thai-ornaments/kanok-frame-gold.webp',
    nameTh: 'กรอบลายรดน้ำทอง',
    nameEn: 'Gold Lai Rod Nam Frame',
    defaultWidth: 260,
    darkPreview: true,
  },
  {
    id: 'kanok-corner-gold',
    src: '/assets/thai-ornaments/kanok-corner-gold.webp',
    nameTh: 'มุมกนกเปลวทอง',
    nameEn: 'Gold Kanok Corner',
    defaultWidth: 120,
    darkPreview: true,
  },
  {
    id: 'phum-crest-gold',
    src: '/assets/thai-ornaments/phum-crest-gold.webp',
    nameTh: 'ยอดพุ่มข้าวบิณฑ์',
    nameEn: 'Phum Khao Bin Crest',
    defaultWidth: 96,
    darkPreview: true,
  },
  {
    id: 'phum-pendant-gold',
    src: '/assets/thai-ornaments/phum-pendant-gold.webp',
    nameTh: 'ลายพุ่มข้าวบิณฑ์ล่าง',
    nameEn: 'Gold Floral Pendant',
    defaultWidth: 110,
    darkPreview: true,
  },
  {
    id: 'sabai-gold-drape',
    src: '/assets/thai-ornaments/sabai-gold-drape.webp',
    nameTh: 'สไบจีบยกทอง',
    nameEn: 'Pleated Gold Sabai',
    defaultWidth: 190,
    darkPreview: false,
  },
  {
    id: 'chakri-frame-gold',
    src: '/assets/thai-ornaments/chakri-frame-gold.webp',
    nameTh: 'กรอบกนกจักรีทอง',
    nameEn: 'Chakri Gold Frame',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'chakri-lotus-crest',
    src: '/assets/thai-ornaments/chakri-lotus-crest.webp',
    nameTh: 'ยอดดอกบัวจักรี',
    nameEn: 'Chakri Lotus Crest',
    defaultWidth: 84,
    darkPreview: false,
  },
  {
    id: 'chakri-hem-gold',
    src: '/assets/thai-ornaments/chakri-hem-gold.webp',
    nameTh: 'เชิงซิ่นจักรีทอง',
    nameEn: 'Chakri Gold Hem',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'prachayam-corner-gold',
    src: '/assets/thai-ornaments/prachayam-corner-gold.webp',
    nameTh: 'มุมประจำยามทอง',
    nameEn: 'Prachayam Corner',
    defaultWidth: 110,
    darkPreview: true,
  },
  {
    id: 'yokthong-hem-gold',
    src: '/assets/thai-ornaments/yokthong-hem-gold.webp',
    nameTh: 'เชิงซิ่นยกทอง',
    nameEn: 'Yok Thong Hem',
    defaultWidth: 250,
    darkPreview: true,
  },
  {
    id: 'pikul-pearl-corner',
    src: '/assets/thai-ornaments/pikul-pearl-corner.webp',
    nameTh: 'มุมดอกพิกุลไข่มุก',
    nameEn: 'Pikul & Pearl Corner',
    defaultWidth: 130,
    darkPreview: true,
  },
  {
    id: 'krajang-corner-gold',
    src: '/assets/thai-ornaments/krajang-corner-gold.webp',
    nameTh: 'มุมกระจังตาอ้อย',
    nameEn: 'Krajang Gold Corner',
    defaultWidth: 115,
    darkPreview: true,
  },
  {
    id: 'yokdok-hem-emerald',
    src: '/assets/thai-ornaments/yokdok-hem-emerald.webp',
    nameTh: 'เชิงยกดอกมรกต',
    nameEn: 'Emerald Yok Dok Hem',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'mudmee-hem-indigo',
    src: '/assets/thai-ornaments/mudmee-hem-indigo.webp',
    nameTh: 'เชิงมัดหมี่สีคราม',
    nameEn: 'Indigo Mudmee Hem',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'praewa-band-red',
    src: '/assets/thai-ornaments/praewa-band-red.webp',
    nameTh: 'แถบผ้าไหมแพรวา',
    nameEn: 'Praewa Silk Band',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'yokdok-hem-terracotta',
    src: '/assets/thai-ornaments/yokdok-hem-terracotta.webp',
    nameTh: 'เชิงยกดอกชาไทย',
    nameEn: 'Terracotta Yok Dok',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'boromphiman-frame-gold',
    src: '/assets/thai-ornaments/boromphiman-frame-gold.webp',
    nameTh: 'กรอบประจำยามทอง',
    nameEn: 'Boromphiman Frame',
    defaultWidth: 260,
    darkPreview: true,
  },
  {
    id: 'amarin-frame-gold',
    src: '/assets/thai-ornaments/amarin-frame-gold.webp',
    nameTh: 'กรอบอมรินทร์ยกทอง',
    nameEn: 'Amarin Gold Frame',
    defaultWidth: 260,
    darkPreview: true,
  },
  {
    id: 'chitralada-frame-emerald',
    src: '/assets/thai-ornaments/chitralada-frame-emerald.webp',
    nameTh: 'กรอบยกดอกมรกต',
    nameEn: 'Chitralada Frame',
    defaultWidth: 260,
    darkPreview: false,
  },
  {
    id: 'siampop-frame-terracotta',
    src: '/assets/thai-ornaments/siampop-frame-terracotta.webp',
    nameTh: 'กรอบยกดอกชาไทย',
    nameEn: 'Siam Pop Frame',
    defaultWidth: 260,
    darkPreview: false,
  },
];

const CORE_GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Kanit:wght@400;600;700;800&family=Mali:wght@600;700&family=Noto+Serif+Thai:wght@500;600;700&family=Playfair+Display:wght@700&family=Prompt:wght@400;600;700;800&family=Sarabun:wght@400;600;700&family=Sriracha&display=swap';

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
      document.fonts.load('700 24px "Noto Serif Thai"'),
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
