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
  | 'crown';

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
        <path d="M8 24 C21 12, 43 12, 56 24" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M16 34 C25 25, 39 25, 48 34" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M24 44 C28.5 39.5, 35.5 39.5, 40 44" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="32" cy="53" r="4.5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'coffee',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M12 24 H44 V42 C44 49 38 54 31 54 H25 C18 54 12 49 12 42 Z" fill="none" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M44 28 H50 C54 28 56 31 56 35 C56 39 54 42 50 42 H44" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M22 10 C22 14 25 14 25 18" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M32 8 C32 13 35 13 35 18" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'utensils',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M18 10 V28 C18 33 22 35 22 35 V54" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="13" y1="10" x2="13" y2="25" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
        <line x1="23" y1="10" x2="23" y2="25" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
        <path d="M44 10 C50 10 52 18 52 26 C52 32 48 35 44 35 V54" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'wallet',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="8" y="16" width="48" height="34" rx="8" fill="none" stroke="${c}" stroke-width="4.5"/>
        <path d="M38 28 H56 V38 H38 C35 38 33 35.8 33 33 C33 30.2 35 28 38 28 Z" fill="${c}"/>
        <circle cx="40" cy="33" r="2.5" fill="#ffffff"/>
      </svg>`,
  },
  {
    id: 'social',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <circle cx="48" cy="16" r="7" fill="${c}"/>
        <circle cx="16" cy="32" r="7" fill="${c}"/>
        <circle cx="48" cy="48" r="7" fill="${c}"/>
        <line x1="22" y1="29" x2="42" y2="19" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="22" y1="35" x2="42" y2="45" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'arrow',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M14 14 C14 36, 26 46, 48 46" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
        <path d="M38 36 L50 46 L38 56" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  },
  {
    id: 'sparkle',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M32 6 L38 26 L58 32 L38 38 L32 58 L26 38 L6 32 L26 26 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'heart',
    defaultColor: '#e11d48',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M32 54 C32 54 10 40 10 23 C10 15 16 10 23 10 C27.5 10 30.8 12.6 32 15.5 C33.2 12.6 36.5 10 41 10 C48 10 54 15 54 23 C54 40 32 54 32 54 Z" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'star',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <polygon points="32,6 39.8,22.4 58,24.8 44.6,37.4 48,55.5 32,46.6 16,55.5 19.4,37.4 6,24.8 24.2,22.4" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'pin',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M32 8 C20 8 12 16.5 12 27.5 C12 42 32 57 32 57 C32 57 52 42 52 27.5 C52 16.5 44 8 32 8 Z" fill="${c}"/>
        <circle cx="32" cy="27" r="7.5" fill="#ffffff"/>
      </svg>`,
  },
  {
    id: 'phone',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="18" y="6" width="28" height="52" rx="6" fill="none" stroke="${c}" stroke-width="4.5"/>
        <circle cx="32" cy="49" r="2.8" fill="${c}"/>
        <line x1="27" y1="13" x2="37" y2="13" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
  },
  {
    id: 'gift',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <rect x="10" y="24" width="44" height="10" rx="3" fill="${c}"/>
        <rect x="14" y="34" width="36" height="22" rx="4" fill="none" stroke="${c}" stroke-width="4.5"/>
        <line x1="32" y1="24" x2="32" y2="56" stroke="${c}" stroke-width="4.5"/>
        <path d="M32 24 C22 24 18 14 25 12 C29 11 32 18 32 24 Z" fill="none" stroke="${c}" stroke-width="4"/>
        <path d="M32 24 C42 24 46 14 39 12 C35 11 32 18 32 24 Z" fill="none" stroke="${c}" stroke-width="4"/>
      </svg>`,
  },
  {
    id: 'crown',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M8 46 L14 20 L26 32 L32 14 L38 32 L50 20 L56 46 Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="10" y="50" width="44" height="5" rx="2.5" fill="${c}"/>
      </svg>`,
  },
  {
    id: 'scanme',
    defaultColor: '#18181b',
    buildSvg: (c) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 54" width="180" height="54">
        <rect x="2" y="2" width="176" height="50" rx="25" fill="${c}"/>
        <text x="90" y="34" text-anchor="middle" font-family="Prompt, Inter, sans-serif" font-size="22" font-weight="800" letter-spacing="2" fill="#ffffff">SCAN ME</text>
      </svg>`,
  },
];

const CORE_GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Kanit:wght@400;600;700&family=Prompt:wght@400;600;700;800&family=Sarabun:wght@400;600;700&display=swap';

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
