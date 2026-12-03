export type WorkspaceSidebarTab = 'elements' | 'templates' | 'properties';
export type MobileDockTab = 'qr' | 'elements' | 'templates' | 'properties';

export type ModularTemplateCategory =
  | 'all'
  | 'thai'
  | 'cafe'
  | 'payment'
  | 'social'
  | 'business';

export type ModularTemplateId =
  | 'qr-only'
  | 'minimal-card'
  | 'cafe-wifi'
  | 'restaurant-menu'
  | 'coffee-craft'
  | 'hotel-wifi'
  | 'payment-standee'
  | 'promptpay-gold'
  | 'tip-jar'
  | 'delivery-order'
  | 'social-promo'
  | 'line-oa'
  | 'ig-follow'
  | 'google-review'
  | 'flash-sale'
  | 'business-card'
  | 'event-pass'
  | 'editorial-pay'
  | 'mono-grid-menu'
  | 'olive-checkout'
  | 'berry-sweet-pay'
  | 'retro-blob-order'
  | 'rose-arch-pay'
  | 'civic-megaphone'
  | 'pop-sticker-scan'
  | 'amber-square-frame'
  | 'split-brand-card'
  | 'pastel-bank-pay'
  | 'emerald-survey'
  | 'sunshine-feedback'
  | 'ribbon-vip-promo'
  // Thai Heritage (ชุดไทย) 10 Editable Templates
  | 'thai-chakkraphat'
  | 'thai-chakri'
  | 'thai-siwalai'
  | 'thai-boromphiman'
  | 'thai-dusit'
  | 'thai-chitralada'
  | 'thai-rueanton'
  | 'thai-amarin'
  | 'thai-isan'
  | 'thai-siampop';

export type FontScriptCode = 'TH' | 'EN' | 'JP' | 'KR' | 'ZH' | 'VN';

export type FontCategory = 'sans' | 'serif' | 'display' | 'handwriting';

export interface WorkspaceFontDef {
  id: string;
  label: string;
  category: FontCategory;
  scripts: FontScriptCode[];
  googleQuery: string;
}

export const WORKSPACE_FONTS: WorkspaceFontDef[] = [
  // Thai + English (TH / EN)
  {
    id: 'Prompt',
    label: 'Prompt',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'Prompt:wght@400;600;700;800',
  },
  {
    id: 'Kanit',
    label: 'Kanit',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'Kanit:wght@400;600;700',
  },
  {
    id: 'Sarabun',
    label: 'Sarabun',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'Sarabun:wght@400;600;700',
  },
  {
    id: 'Noto Sans Thai',
    label: 'Noto Sans Thai',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'Noto+Sans+Thai:wght@400;600;700',
  },
  {
    id: 'Noto Serif Thai',
    label: 'Noto Serif Thai',
    category: 'serif',
    scripts: ['TH', 'EN'],
    googleQuery: 'Noto+Serif+Thai:wght@500;600;700',
  },
  {
    id: 'IBM Plex Sans Thai',
    label: 'IBM Plex Sans Thai',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'IBM+Plex+Sans+Thai:wght@400;600;700',
  },
  {
    id: 'Anuphan',
    label: 'Anuphan',
    category: 'sans',
    scripts: ['TH', 'EN'],
    googleQuery: 'Anuphan:wght@400;600;700',
  },
  {
    id: 'Mitr',
    label: 'Mitr',
    category: 'display',
    scripts: ['TH', 'EN'],
    googleQuery: 'Mitr:wght@400;600;700',
  },
  {
    id: 'Chakra Petch',
    label: 'Chakra Petch',
    category: 'display',
    scripts: ['TH', 'EN'],
    googleQuery: 'Chakra+Petch:wght@400;600;700',
  },
  {
    id: 'Sriracha',
    label: 'Sriracha',
    category: 'handwriting',
    scripts: ['TH', 'EN'],
    googleQuery: 'Sriracha',
  },
  {
    id: 'Mali',
    label: 'Mali',
    category: 'handwriting',
    scripts: ['TH', 'EN'],
    googleQuery: 'Mali:wght@400;600;700',
  },
  {
    id: 'Pattaya',
    label: 'Pattaya',
    category: 'display',
    scripts: ['TH', 'EN'],
    googleQuery: 'Pattaya',
  },
  {
    id: 'Charm',
    label: 'Charm',
    category: 'serif',
    scripts: ['TH', 'EN'],
    googleQuery: 'Charm:wght@400;700',
  },

  // English / Latin Design Fonts (EN)
  {
    id: 'Inter',
    label: 'Inter',
    category: 'sans',
    scripts: ['EN'],
    googleQuery: 'Inter:wght@400;600;700;800',
  },
  {
    id: 'Montserrat',
    label: 'Montserrat',
    category: 'sans',
    scripts: ['EN'],
    googleQuery: 'Montserrat:wght@400;600;700;800',
  },
  {
    id: 'Poppins',
    label: 'Poppins',
    category: 'sans',
    scripts: ['EN'],
    googleQuery: 'Poppins:wght@400;600;700',
  },
  {
    id: 'Space Grotesk',
    label: 'Space Grotesk',
    category: 'sans',
    scripts: ['EN'],
    googleQuery: 'Space+Grotesk:wght@400;600;700',
  },
  {
    id: 'Playfair Display',
    label: 'Playfair Display',
    category: 'serif',
    scripts: ['EN'],
    googleQuery: 'Playfair+Display:wght@400;600;700',
  },
  {
    id: 'Cinzel',
    label: 'Cinzel',
    category: 'serif',
    scripts: ['EN'],
    googleQuery: 'Cinzel:wght@400;600;700',
  },
  {
    id: 'Bebas Neue',
    label: 'Bebas Neue',
    category: 'display',
    scripts: ['EN'],
    googleQuery: 'Bebas+Neue',
  },
  {
    id: 'Oswald',
    label: 'Oswald',
    category: 'display',
    scripts: ['EN'],
    googleQuery: 'Oswald:wght@400;600;700',
  },
  {
    id: 'Righteous',
    label: 'Righteous',
    category: 'display',
    scripts: ['EN'],
    googleQuery: 'Righteous',
  },
  {
    id: 'Pacifico',
    label: 'Pacifico',
    category: 'handwriting',
    scripts: ['EN'],
    googleQuery: 'Pacifico',
  },
  {
    id: 'Dancing Script',
    label: 'Dancing Script',
    category: 'handwriting',
    scripts: ['EN'],
    googleQuery: 'Dancing+Script:wght@400;600;700',
  },
  {
    id: 'Caveat',
    label: 'Caveat',
    category: 'handwriting',
    scripts: ['EN'],
    googleQuery: 'Caveat:wght@400;600;700',
  },
];

/**
 * Resolves the user's local script badge code from IP country / locale.
 * Currently active for Thailand (TH); designed to expand cleanly to JP, KR, VN, ZH in the future.
 */
export function resolveLocalScriptCode(
  isThaiIp: boolean,
  locale: string
): FontScriptCode | null {
  if (isThaiIp || locale === 'th') return 'TH';
  return null;
}

export const LIVE_QR_OBJECT_ID = 'live-qr-object';

export const SERIALIZED_CUSTOM_PROPS = [
  'qrObjectId',
  'photoSrc',
  'photoFrameEmpty',
  'photoCrop',
  'lockMovementX',
  'lockMovementY',
  'lockScalingX',
  'lockScalingY',
  'lockRotation',
  'hasControls',
] as const;

export type PhotoFrameShape =
  | 'none'
  | 'rounded'
  | 'circle'
  | 'arch'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'pill';

export type PhotoCropAspect = 'auto' | '1:1' | '4:3' | '3:4' | '16:9';

export interface PhotoFrameState {
  shape: PhotoFrameShape;
  aspect: PhotoCropAspect;
  zoom: number;
  panX: number;
  panY: number;
}

export interface SelectedObjectProps {
  isQr: boolean;
  kind: 'text' | 'rect' | 'shape' | 'svg' | 'image';
  fill: string;
  fillMode: 'solid' | 'gradient';
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  supportsGradient: boolean;
  stroke: string;
  strokeWidth: number;
  rx: number;
  opacity: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  textAlign: string;
  photoFrameEmpty?: boolean;
  photoCrop?: PhotoFrameState;
  hasEditablePhoto?: boolean;
  locked?: boolean;
}
