import type {
  DotType,
  CornerSquareType,
  CornerDotType,
} from 'qr-code-styling';

export type QrContentType =
  | 'url'
  | 'wifi'
  | 'vcard'
  | 'text'
  | 'email'
  | 'whatsapp'
  | 'promptpay';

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
}

export type ColorMode = 'solid' | 'gradient';
export type PresetLogoId =
  | 'none'
  | 'wifi'
  | 'instagram'
  | 'line'
  | 'promptpay'
  | 'facebook'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'custom';
export type FrameStyle = 'none' | 'bottom' | 'top';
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
  frameColor: string;
  frameTextColor: string;
}

export type ScannabilityLevel = 'excellent' | 'caution' | 'poor';

export interface ContrastReport {
  ratio: number;
  level: ScannabilityLevel;
  isInverted: boolean;
  fgLuminance: number;
  bgLuminance: number;
}
