import {
  siApplepay,
  siDiscord,
  siFacebook,
  siGithub,
  siGoogle,
  siGooglemaps,
  siGooglepay,
  siGrab,
  siInstagram,
  siLine,
  siMessenger,
  siNotion,
  siPaypal,
  siPinterest,
  siReddit,
  siShopee,
  siSnapchat,
  siSpotify,
  siTelegram,
  siThreads,
  siTiktok,
  siTwitch,
  siWechat,
  siWhatsapp,
  siX,
  siYoutube,
  siZoom,
  type SimpleIcon,
} from 'simple-icons';
import type { BuiltInLogoId } from './types';

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Wraps an official 24x24 simple-icons vector path into a crisp 64x64 rounded badge.
 */
function officialBrandBadge(
  icon: SimpleIcon,
  options?: {
    bg?: string;
    fg?: string;
    gradient?: { id: string; stops: Array<[string, string]> };
    stroke?: string;
    scale?: number;
  }
): string {
  const scale = options?.scale ?? 1.5;
  const offset = (64 - 24 * scale) / 2;
  const fg = options?.fg ?? '#ffffff';
  const bgFill = options?.gradient
    ? `url(#${options.gradient.id})`
    : options?.bg ?? `#${icon.hex}`;
  const defs = options?.gradient
    ? `<defs><linearGradient id="${options.gradient.id}" x1="0%" y1="100%" x2="100%" y2="0%">${options.gradient.stops
        .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
        .join('')}</linearGradient></defs>`
    : '';
  const borderAttr = options?.stroke
    ? ` stroke="${options.stroke}" stroke-width="2"`
    : '';

  return svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<rect x="1" y="1" width="62" height="62" rx="15" fill="${bgFill}"${borderAttr}/><g transform="translate(${offset}, ${offset}) scale(${scale})"><path d="${icon.path}" fill="${fg}"/></g></svg>`
  );
}

export type LogoCategoryId = 'social' | 'foodWifi' | 'paymentShop' | 'business';

export interface LogoCategoryGroup {
  id: LogoCategoryId;
  logos: BuiltInLogoId[];
}

export const LOGO_CATEGORY_GROUPS: LogoCategoryGroup[] = [
  {
    id: 'social',
    logos: [
      'line',
      'instagram',
      'facebook',
      'tiktok',
      'youtube',
      'whatsapp',
      'x',
      'telegram',
      'linkedin',
      'messenger',
      'threads',
      'discord',
      'spotify',
      'pinterest',
      'snapchat',
      'wechat',
      'twitch',
      'reddit',
    ],
  },
  {
    id: 'foodWifi',
    logos: [
      'wifi',
      'grab',
      'lineman',
      'robinhood',
      'wongnai',
      'menu',
      'coffee',
      'utensils',
      'cake',
      'cocktail',
      'delivery',
    ],
  },
  {
    id: 'paymentShop',
    logos: [
      'promptpay',
      'shopee',
      'lazada',
      'truemoney',
      'tiktokShop',
      'paypal',
      'applePay',
      'googlePay',
      'wallet',
      'shop',
      'tag',
      'gift',
      'star',
    ],
  },
  {
    id: 'business',
    logos: [
      'googleMaps',
      'googleReview',
      'zoom',
      'notion',
      'github',
      'globe',
      'phone',
      'mail',
      'mapPin',
      'calendar',
    ],
  },
];

/**
 * 52 self-contained crisp vector SVG icons powered by official simple-icons brand paths
 * + clean utility/Thai brand badges (zero network dependencies; identical in Preview, PNG, SVG & PDF).
 */
export const PRESET_LOGO_DATA_URLS: Record<BuiltInLogoId, string> = {
  // --- SOCIAL & CHAT (Official simple-icons) ---
  line: officialBrandBadge(siLine, { bg: '#06C755', scale: 1.55 }),
  instagram: officialBrandBadge(siInstagram, {
    gradient: {
      id: 'ig',
      stops: [
        ['0%', '#F58529'],
        ['50%', '#DD2A7B'],
        ['100%', '#515BD4'],
      ],
    },
    scale: 1.5,
  }),
  facebook: officialBrandBadge(siFacebook, { bg: '#1877F2', scale: 1.55 }),
  tiktok: officialBrandBadge(siTiktok, { bg: '#09090b', scale: 1.5 }),
  youtube: officialBrandBadge(siYoutube, { bg: '#FF0000', scale: 1.55 }),
  whatsapp: officialBrandBadge(siWhatsapp, { bg: '#25D366', scale: 1.55 }),
  x: officialBrandBadge(siX, { bg: '#09090b', scale: 1.4 }),
  telegram: officialBrandBadge(siTelegram, { bg: '#26A5E4', scale: 1.55 }),
  linkedin: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#0A66C2"/>
      <circle cx="20.5" cy="20.5" r="3.8" fill="#ffffff"/>
      <rect x="17" y="27.5" width="7" height="20" rx="1.2" fill="#ffffff"/>
      <path d="M29 27.5h6.5v2.9c1.3-2 3.6-3.4 6.7-3.4 5.4 0 8.8 3.5 8.8 9.6V47.5h-7v-9.8c0-2.9-1.2-4.6-3.8-4.6-2.5 0-4.2 1.7-4.2 4.6v9.8h-7V27.5z" fill="#ffffff"/>
    </svg>`
  ),
  messenger: officialBrandBadge(siMessenger, {
    gradient: {
      id: 'msg',
      stops: [
        ['0%', '#0084FF'],
        ['55%', '#A033FF'],
        ['100%', '#FF5280'],
      ],
    },
    scale: 1.55,
  }),
  threads: officialBrandBadge(siThreads, { bg: '#09090b', scale: 1.5 }),
  discord: officialBrandBadge(siDiscord, { bg: '#5865F2', scale: 1.55 }),
  spotify: officialBrandBadge(siSpotify, { bg: '#1DB954', scale: 1.55 }),
  pinterest: officialBrandBadge(siPinterest, { bg: '#BD081C', scale: 1.55 }),
  snapchat: officialBrandBadge(siSnapchat, {
    bg: '#FFFC00',
    fg: '#09090b',
    scale: 1.55,
  }),
  wechat: officialBrandBadge(siWechat, { bg: '#07C160', scale: 1.6 }),
  twitch: officialBrandBadge(siTwitch, { bg: '#9146FF', scale: 1.48 }),
  reddit: officialBrandBadge(siReddit, { bg: '#FF4500', scale: 1.55 }),

  // --- FOOD, DELIVERY & WI-FI ---
  wifi: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#0f172a"/>
      <path d="M14 26c10-10 26-10 36 0" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M21 34c6-6 16-6 22 0" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="32" cy="43.5" r="4" fill="#10b981"/>
    </svg>`
  ),
  grab: officialBrandBadge(siGrab, { bg: '#00B14F', scale: 1.85 }),
  lineman: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#00B900"/>
      <text x="32" y="29" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="13" fill="#ffffff">LINE</text>
      <text x="32" y="45" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="14" fill="#fde047">MAN</text>
    </svg>`
  ),
  robinhood: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#7C2AE8"/>
      <circle cx="32" cy="32" r="16" fill="none" stroke="#ffffff" stroke-width="3.2"/>
      <path d="M23 36c3-9 11-12 19-12-2 9-7 15-15 16l-4-4z" fill="#ffffff"/>
    </svg>`
  ),
  wongnai: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#0284C7"/>
      <path d="M15 24l6 20 7-13 4 13 7-13 6 13 4-20" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  ),
  menu: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#b91c1c"/>
      <rect x="17" y="14" width="30" height="36" rx="5" fill="none" stroke="#ffffff" stroke-width="3.2"/>
      <line x1="23" y1="24" x2="41" y2="24" stroke="#fde68a" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="23" y1="32" x2="41" y2="32" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      <line x1="23" y1="40" x2="35" y2="40" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  ),
  coffee: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#5c3a21"/>
      <path d="M18 26h22v11a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9V26z" fill="#ffffff"/>
      <path d="M40 28h4a5 5 0 0 1 0 10h-4" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="16" y1="49" x2="44" y2="49" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M25 16c0 2.5 2 2.5 2 5M33 16c0 2.5 2 2.5 2 5" fill="none" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`
  ),
  utensils: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#ea580c"/>
      <path d="M22 16v12c0 3 2.5 5 5 5v15M22 16v10M27 16v10M32 16v12c0 3-2.5 5-5 5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M42 16v32M42 16c4.5 2 5 8 5 14h-5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  ),
  cake: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#db2777"/>
      <rect x="16" y="30" width="32" height="17" rx="4" fill="#ffffff"/>
      <path d="M16 36c4 3 8-3 12 0s8-3 12 0 4-3 8 0" fill="none" stroke="#fbcfe8" stroke-width="3" stroke-linecap="round"/>
      <line x1="32" y1="21" x2="32" y2="30" stroke="#fde68a" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="32" cy="17" r="3" fill="#fde047"/>
    </svg>`
  ),
  cocktail: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#312e81"/>
      <path d="M18 19h28L32 35z" fill="#f472b6" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      <line x1="32" y1="35" x2="32" y2="48" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="24" y1="48" x2="40" y2="48" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`
  ),
  delivery: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#15803d"/>
      <rect x="14" y="21" width="21" height="16" rx="3" fill="#ffffff"/>
      <path d="M35 27h9l5 6v4H35V27z" fill="#bbf7d0"/>
      <circle cx="22" cy="42" r="4.5" fill="#ffffff"/>
      <circle cx="43" cy="42" r="4.5" fill="#ffffff"/>
    </svg>`
  ),

  // --- PAYMENT & SHOP ---
  promptpay: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#113566"/>
      <rect x="8" y="8" width="48" height="48" rx="11" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
      <text x="32" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#ffffff">Prompt</text>
      <text x="32" y="44" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="#38bdf8">Pay</text>
    </svg>`
  ),
  shopee: officialBrandBadge(siShopee, { bg: '#EE4D2D', scale: 1.55 }),
  lazada: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="laz" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0F146D"/>
          <stop offset="55%" stop-color="#D61C69"/>
          <stop offset="100%" stop-color="#FF6A00"/>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="15" fill="url(#laz)"/>
      <path d="M32 48L17 34c-4-4-4-10.5 0-14.5 3.8-3.8 10-3.8 13.8 0L32 20.8l1.2-1.3c3.8-3.8 10-3.8 13.8 0 4 4 4 10.5 0 14.5L32 48z" fill="#ffffff"/>
      <text x="32" y="37" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="15" fill="#0F146D">L</text>
    </svg>`
  ),
  truemoney: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="tmn" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FF7A00"/>
          <stop offset="100%" stop-color="#E11D48"/>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="15" fill="url(#tmn)"/>
      <text x="32" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="14" fill="#ffffff">true</text>
      <text x="32" y="44" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="11" fill="#fde68a">money</text>
    </svg>`
  ),
  tiktokShop: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#09090b"/>
      <path d="M18 24h28l-2 25H20l-2-25z" fill="#ffffff"/>
      <path d="M25 24v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#25F4EE" stroke-width="3.2" stroke-linecap="round"/>
      <g transform="translate(23, 27) scale(0.75)">
        <path d="${siTiktok.path}" fill="#09090b"/>
      </g>
    </svg>`
  ),
  paypal: officialBrandBadge(siPaypal, { bg: '#003087', scale: 1.5 }),
  applePay: officialBrandBadge(siApplepay, { bg: '#09090b', scale: 1.9 }),
  googlePay: officialBrandBadge(siGooglepay, {
    bg: '#ffffff',
    fg: '#3c4043',
    stroke: '#e4e4e7',
    scale: 1.9,
  }),
  wallet: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#059669"/>
      <rect x="14" y="20" width="36" height="26" rx="5" fill="#ffffff"/>
      <rect x="34" y="28" width="16" height="10" rx="4" fill="#059669"/>
      <circle cx="40" cy="33" r="2.2" fill="#ffffff"/>
    </svg>`
  ),
  shop: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#0f766e"/>
      <path d="M18 25h28l-2.5 23h-23L18 25z" fill="#ffffff"/>
      <path d="M25 25v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="27" cy="33" r="2" fill="#0f766e"/>
      <circle cx="37" cy="33" r="2" fill="#0f766e"/>
    </svg>`
  ),
  tag: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#dc2626"/>
      <path d="M18 18h14l16 16-14 14-16-16V18z" fill="#ffffff"/>
      <circle cx="25" cy="25" r="3" fill="#dc2626"/>
    </svg>`
  ),
  gift: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#7c3aed"/>
      <rect x="16" y="26" width="32" height="22" rx="4" fill="#ffffff"/>
      <rect x="14" y="21" width="36" height="7" rx="2.5" fill="#fde68a"/>
      <rect x="29.5" y="21" width="5" height="27" fill="#7c3aed"/>
      <path d="M32 21c-4-6-10-4-8 0M32 21c4-6 10-4 8 0" fill="none" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  ),
  star: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#f59e0b"/>
      <polygon points="32,14 37.5,25.5 50,27.2 41,36 43.2,48.5 32,42.5 20.8,48.5 23,36 14,27.2 26.5,25.5" fill="#ffffff"/>
    </svg>`
  ),

  // --- BUSINESS, MAPS & PRODUCTIVITY ---
  googleMaps: officialBrandBadge(siGooglemaps, {
    bg: '#ffffff',
    fg: '#4285F4',
    stroke: '#e4e4e7',
    scale: 1.55,
  }),
  googleReview: officialBrandBadge(siGoogle, {
    bg: '#4285F4',
    scale: 1.5,
  }),
  zoom: officialBrandBadge(siZoom, { bg: '#0B5CFF', scale: 1.85 }),
  notion: officialBrandBadge(siNotion, {
    bg: '#ffffff',
    fg: '#09090b',
    stroke: '#e4e4e7',
    scale: 1.55,
  }),
  github: officialBrandBadge(siGithub, { bg: '#181717', scale: 1.55 }),
  globe: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#1e293b"/>
      <circle cx="32" cy="32" r="16" fill="none" stroke="#ffffff" stroke-width="3"/>
      <ellipse cx="32" cy="32" rx="7.5" ry="16" fill="none" stroke="#38bdf8" stroke-width="2.6"/>
      <line x1="16" y1="32" x2="48" y2="32" stroke="#ffffff" stroke-width="2.6"/>
    </svg>`
  ),
  phone: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#0284c7"/>
      <path d="M22 17h6l3 7-4 3a18 18 0 0 0 10 10l3-4 7 3v6a4 4 0 0 1-4 4C27 46 18 37 18 21a4 4 0 0 1 4-4z" fill="#ffffff"/>
    </svg>`
  ),
  mail: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#4f46e5"/>
      <rect x="14" y="20" width="36" height="24" rx="4" fill="#ffffff"/>
      <path d="M16 22l16 12 16-12" fill="none" stroke="#4f46e5" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  ),
  mapPin: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#e11d48"/>
      <path d="M32 14c-8.3 0-15 6.6-15 14.8 0 10.6 15 22.2 15 22.2s15-11.6 15-22.2C47 20.6 40.3 14 32 14z" fill="#ffffff"/>
      <circle cx="32" cy="28" r="5.5" fill="#e11d48"/>
    </svg>`
  ),
  calendar: svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#6d28d9"/>
      <rect x="15" y="19" width="34" height="30" rx="5" fill="#ffffff"/>
      <rect x="15" y="19" width="34" height="9" rx="4" fill="#c4b5fd"/>
      <line x1="24" y1="14" x2="24" y2="22" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="40" y1="14" x2="40" y2="22" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="25" cy="36" r="2.5" fill="#6d28d9"/>
      <circle cx="32" cy="36" r="2.5" fill="#6d28d9"/>
      <circle cx="39" cy="36" r="2.5" fill="#6d28d9"/>
    </svg>`
  ),
};
