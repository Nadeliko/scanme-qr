import type { Gradient, Options } from 'qr-code-styling';
import { DEFAULT_QR_FALLBACK_URL } from '../constants';
import type { QrStyleConfig } from '../types';

/**
 * Encodes a JS string into a UTF-8 byte string so qrcode-generator inside qr-code-styling
 * preserves Thai and other non-ASCII characters accurately when scanned on iOS/Android.
 */
export function encodeUtf8ForQr(value: string): {
  encoded: string;
  hasNonAscii: boolean;
} {
  const hasNonAscii = /[^\x00-\x7F]/.test(value);
  if (!hasNonAscii) {
    return { encoded: value, hasNonAscii: false };
  }
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return { encoded: binary, hasNonAscii: true };
}

export function buildQrOptions(
  data: string,
  style: QrStyleConfig,
  size = 248,
  margin = 8
): Options {
  const rawData = data || DEFAULT_QR_FALLBACK_URL;
  const { encoded, hasNonAscii } = encodeUtf8ForQr(rawData);

  const gradient: Gradient | undefined =
    style.colorMode === 'gradient'
      ? {
          type: 'linear',
          rotation: (style.gradientAngle * Math.PI) / 180,
          colorStops: [
            { offset: 0, color: style.gradientStart },
            { offset: 1, color: style.gradientEnd },
          ],
        }
      : undefined;

  const colorOption =
    style.colorMode === 'gradient'
      ? { gradient }
      : { color: style.foregroundColor };

  return {
    width: size,
    height: size,
    type: 'svg',
    data: encoded,
    margin,
    qrOptions: {
      errorCorrectionLevel: style.logoDataUrl ? 'H' : 'M',
      ...(hasNonAscii ? { mode: 'Byte' } : {}),
    },
    image: style.logoDataUrl ?? undefined,
    imageOptions: {
      hideBackgroundDots: style.logoHideDots ?? true,
      imageSize: style.logoSize ?? 0.36,
      margin: Math.round(((style.logoMargin ?? 6) / 248) * size),
      crossOrigin: 'anonymous',
    },
    dotsOptions: {
      type: style.dotType,
      ...colorOption,
    },
    cornersSquareOptions: {
      type: style.cornerSquareType,
      ...colorOption,
    },
    cornersDotOptions: {
      type: style.cornerDotType,
      ...colorOption,
    },
    backgroundOptions: {
      color: style.backgroundColor,
    },
  };
}
