import type {
  DotType,
  CornerSquareType,
  CornerDotType,
} from 'qr-code-styling';
import type { PrankLockInput } from '@/features/prank-lock/types';

export type QrContentType =
  | 'url'
  | 'wifi'
  | 'vcard'
  | 'text'
  | 'email'
  | 'whatsapp'
  | 'promptpay'
  | 'prank';

export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export interface UrlPayloadInput {
  url: string;
}

export interface WifiPayloadInput {
  ssid: string;
  password: string;
  encryption: WifiEncryption;
  hidden: boolean;
}

export interface VCardPayloadInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  organization: string;
  title: string;
  website: string;
}

export interface TextPayloadInput {
  text: string;
}

export interface EmailPayloadInput {
  to: string;
  subject: string;
  body: string;
}

export interface WhatsAppPayloadInput {
  phone: string;
  message: string;
}

export interface PromptPayPayloadInput {
  target: string;
  amount: string;
}

export interface QrFormState {
  url: UrlPayloadInput;
  wifi: WifiPayloadInput;
  vcard: VCardPayloadInput;
  text: TextPayloadInput;
  email: EmailPayloadInput;
  whatsapp: WhatsAppPayloadInput;
  promptpay: PromptPayPayloadInput;
  prank: PrankLockInput;
}

export type ColorMode = 'solid' | 'gradient';

export type BuiltInLogoId =
  // Social & Chat (18)
  | 'line'
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'x'
  | 'telegram'
  | 'linkedin'
  | 'messenger'
  | 'threads'
  | 'discord'
  | 'spotify'
  | 'pinterest'
  | 'snapchat'
  | 'wechat'
  | 'twitch'
  | 'reddit'
  // Food, Delivery & Wi-Fi (11)
  | 'wifi'
  | 'menu'
  | 'coffee'
  | 'utensils'
  | 'cake'
  | 'cocktail'
  | 'delivery'
  | 'grab'
  | 'lineman'
  | 'robinhood'
  | 'wongnai'
  // Payment & Shop (13)
  | 'promptpay'
  | 'shopee'
  | 'lazada'
  | 'truemoney'
  | 'tiktokShop'
  | 'paypal'
  | 'applePay'
  | 'googlePay'
  | 'wallet'
  | 'shop'
  | 'tag'
  | 'gift'
  | 'star'
  // Business, Maps & Productivity (10)
  | 'googleMaps'
  | 'googleReview'
  | 'zoom'
  | 'notion'
  | 'github'
  | 'globe'
  | 'phone'
  | 'mail'
  | 'mapPin'
  | 'calendar';

export type PresetLogoId = 'none' | BuiltInLogoId | 'custom';

export type FrameStyle =
  | 'none'
  | 'bottom'
  | 'top'
  | 'card'
  | 'badge-top'
  | 'polaroid'
  | 'phone'
  | 'ticket'
  | 'double';

export type ExportFormat = 'png' | 'svg' | 'pdf';
export type ImageQrMode = 'halftone' | 'mask';

export interface QrStyleConfig {
  colorMode: ColorMode;
  foregroundColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number; // degrees: 0-360
  backgroundColor: string;
  dotType: DotType;
  cornerSquareType: CornerSquareType;
  cornerDotType: CornerDotType;
  logoPreset: PresetLogoId;
  logoDataUrl: string | null;
  logoSize: number; // 0.2 to 0.45
  logoMargin: number; // 0 to 16 (scaled proportionally on export)
  logoHideDots: boolean;
  imageQrDataUrl: string | null;
  imageQrMode: ImageQrMode;
  imageQrStrength: number; // 0.55 to 1.0 (dot visibility over image)
  frameStyle: FrameStyle;
  frameText: string;
  frameSubtitle: string;
  frameColor: string;
  frameTextColor: string;
  frameAccentColor: string;
  frameRadius: number; // 0 to 36 (px in preview)
  frameBorderWidth: number; // 2 to 12 (px in preview)
  /** Active Unified Template ID (preserved across Vault save & restore) */
  activeTemplateId?: string | null;
  /** Serialized Fabric.js Canvas JSON for lossless re-editing in Design Workspace */
  workspaceCanvasJson?: string | null;
  /** Compact JPEG preview data URL so Dashboard displays the exact saved design */
  previewDataUrl?: string | null;
}

export type ScannabilityLevel = 'excellent' | 'caution' | 'poor';

export interface ContrastReport {
  ratio: number;
  level: ScannabilityLevel;
  isInverted: boolean;
  fgLuminance: number;
  bgLuminance: number;
}
