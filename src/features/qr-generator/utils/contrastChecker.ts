import type { ContrastReport, ScannabilityLevel } from '../types';

interface RGB {
  r: number;
  g: number;
  b: number;
}

/**
 * Parses a #RGB or #RRGGBB hex color into RGB channels (0-255).
 */
export function hexToRgb(hex: string): RGB {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = Number.parseInt(cleaned[0] + cleaned[0], 16);
    const g = Number.parseInt(cleaned[1] + cleaned[1], 16);
    const b = Number.parseInt(cleaned[2] + cleaned[2], 16);
    return {
      r: Number.isNaN(r) ? 0 : r,
      g: Number.isNaN(g) ? 0 : g,
      b: Number.isNaN(b) ? 0 : b,
    };
  }
  if (cleaned.length === 6) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    return {
      r: Number.isNaN(r) ? 0 : r,
      g: Number.isNaN(g) ? 0 : g,
      b: Number.isNaN(b) ? 0 : b,
    };
  }
  return { r: 0, g: 0, b: 0 };
}

/**
 * Computes WCAG 2.1 relative luminance (0.0 = black, 1.0 = white).
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.03928
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (range 1.0 to 21.0).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/**
 * Evaluates QR scannability based on WCAG contrast ratio and foreground/background polarity.
 * For gradients, evaluates the weaker (worst-case) stop against the background so scannability
 * is never overestimated.
 */
export function evaluateScannability(
  foregroundColors: string[],
  backgroundColor: string
): ContrastReport {
  const bgLuminance = getRelativeLuminance(backgroundColor);

  let worstRatio = 21;
  let worstFgLuminance = 0;

  for (const fg of foregroundColors) {
    const ratio = getContrastRatio(fg, backgroundColor);
    if (ratio <= worstRatio) {
      worstRatio = ratio;
      worstFgLuminance = getRelativeLuminance(fg);
    }
  }

  // QR scanners expect dark modules on a light quiet zone.
  const isInverted = worstFgLuminance > bgLuminance;

  let level: ScannabilityLevel;
  if (worstRatio >= 7 && !isInverted) {
    level = 'excellent';
  } else if (worstRatio >= 4.5 && !isInverted) {
    level = 'excellent';
  } else if (worstRatio >= 3.0) {
    level = 'caution';
  } else {
    level = 'poor';
  }

  // Even high-contrast inverted QR codes warrant a caution badge for older cameras.
  if (isInverted && level === 'excellent') {
    level = 'caution';
  }

  return {
    ratio: worstRatio,
    level,
    isInverted,
    fgLuminance: worstFgLuminance,
    bgLuminance,
  };
}
