'use client';

import type {
  PhotoCropAspect,
  PhotoFrameShape,
  PhotoFrameState,
} from './types';

export const PHOTO_FRAME_SHAPES: Array<{
  id: Exclude<PhotoFrameShape, 'none'>;
  svgPath: string;
  viewBox: string;
}> = [
  {
    id: 'circle',
    viewBox: '0 0 40 40',
    svgPath: 'M20 3 A17 17 0 1 0 20 37 A17 17 0 1 0 20 3 Z',
  },
  {
    id: 'rounded',
    viewBox: '0 0 40 40',
    svgPath:
      'M10 4 H30 A6 6 0 0 1 36 10 V30 A6 6 0 0 1 30 36 H10 A6 6 0 0 1 4 30 V10 A6 6 0 0 1 10 4 Z',
  },
  {
    id: 'arch',
    viewBox: '0 0 40 40',
    svgPath: 'M6 19 A14 14 0 0 1 34 19 V36 H6 Z',
  },
  {
    id: 'hexagon',
    viewBox: '0 0 40 40',
    svgPath: 'M20 3 L35 11.5 L35 28.5 L20 37 L5 28.5 L5 11.5 Z',
  },
  {
    id: 'star',
    viewBox: '0 0 40 40',
    svgPath:
      'M20 3 L24.8 13.4 L36.2 14.8 L27.8 22.7 L30 34 L20 28.4 L10 34 L12.2 22.7 L3.8 14.8 L15.2 13.4 Z',
  },
  {
    id: 'heart',
    viewBox: '0 0 40 40',
    svgPath:
      'M20 35 C20 35 5 25.5 5 14.5 C5 8.8 9.4 5 14.2 5 C17.1 5 19.2 6.6 20 8.5 C20.8 6.6 22.9 5 25.8 5 C30.6 5 35 8.8 35 14.5 C35 25.5 20 35 20 35 Z',
  },
  {
    id: 'diamond',
    viewBox: '0 0 40 40',
    svgPath: 'M20 3 L36 20 L20 37 L4 20 Z',
  },
  {
    id: 'pill',
    viewBox: '0 0 40 40',
    svgPath:
      'M13 10 H27 A10 10 0 0 1 27 30 H13 A10 10 0 0 1 13 10 Z',
  },
];

export const DEFAULT_PHOTO_FRAME_STATE: PhotoFrameState = {
  shape: 'none',
  aspect: 'auto',
  zoom: 1,
  panX: 0,
  panY: 0,
};

function drawShapeClipPath(
  ctx: CanvasRenderingContext2D,
  shape: PhotoFrameShape,
  w: number,
  h: number
): void {
  ctx.beginPath();
  if (shape === 'none') {
    ctx.rect(0, 0, w, h);
    ctx.closePath();
    return;
  }

  if (shape === 'rounded') {
    const r = Math.min(w, h) * 0.14;
    ctx.moveTo(r, 0);
    ctx.arcTo(w, 0, w, h, r);
    ctx.arcTo(w, h, 0, h, r);
    ctx.arcTo(0, h, 0, 0, r);
    ctx.arcTo(0, 0, w, 0, r);
    ctx.closePath();
    return;
  }

  if (shape === 'circle') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'pill') {
    const r = Math.min(w, h) / 2;
    ctx.moveTo(r, 0);
    ctx.arcTo(w, 0, w, h, r);
    ctx.arcTo(w, h, 0, h, r);
    ctx.arcTo(0, h, 0, 0, r);
    ctx.arcTo(0, 0, w, 0, r);
    ctx.closePath();
    return;
  }

  if (shape === 'arch') {
    const r = Math.min(w / 2, h * 0.48);
    ctx.moveTo(0, h);
    ctx.lineTo(0, r);
    ctx.arc(w / 2, r, w / 2, Math.PI, 0, false);
    ctx.lineTo(w, h);
    ctx.closePath();
    return;
  }

  if (shape === 'diamond') {
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w / 2, h);
    ctx.lineTo(0, h / 2);
    ctx.closePath();
    return;
  }

  if (shape === 'hexagon') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w * 0.49;
    const ry = h * 0.49;
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    return;
  }

  if (shape === 'star') {
    const cx = w / 2;
    const cy = h / 2;
    const outerR = Math.min(w, h) * 0.49;
    const innerR = outerR * 0.43;
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    return;
  }

  // Heart shape
  const topY = h * 0.28;
  ctx.moveTo(w / 2, h * 0.94);
  ctx.bezierCurveTo(w * 0.12, h * 0.68, 0, h * 0.42, 0, topY);
  ctx.bezierCurveTo(0, h * 0.08, w * 0.2, 0, w * 0.34, 0);
  ctx.bezierCurveTo(w * 0.43, 0, w * 0.48, h * 0.08, w / 2, h * 0.17);
  ctx.bezierCurveTo(w * 0.52, h * 0.08, w * 0.57, 0, w * 0.66, 0);
  ctx.bezierCurveTo(w * 0.8, 0, w, h * 0.08, w, topY);
  ctx.bezierCurveTo(w, h * 0.42, w * 0.88, h * 0.68, w / 2, h * 0.94);
  ctx.closePath();
}

export function getPhotoFrameAspectRatio(
  shape: PhotoFrameShape,
  aspect: PhotoCropAspect,
  naturalW: number,
  naturalH: number
): number {
  if (aspect === '1:1') return 1;
  if (aspect === '4:3') return 4 / 3;
  if (aspect === '3:4') return 3 / 4;
  if (aspect === '16:9') return 16 / 9;

  if (shape === 'arch') return 3 / 4;
  if (shape === 'pill') return 16 / 9;
  if (
    shape === 'circle' ||
    shape === 'hexagon' ||
    shape === 'star' ||
    shape === 'heart' ||
    shape === 'diamond'
  ) {
    return 1;
  }
  return Math.max(0.35, Math.min(2.8, naturalW / Math.max(1, naturalH)));
}

/**
 * Generates an exact SVG path string for any PhotoFrameShape in a [0..w] x [0..h] box,
 * used by PhotoCropModal to draw the camera-style dimmed mask & crisp white border.
 */
export function buildShapeSvgPath(
  shape: PhotoFrameShape,
  w: number,
  h: number
): string {
  if (shape === 'none') {
    return `M0 0 H${w} V${h} H0 Z`;
  }
  if (shape === 'rounded') {
    const r = Math.min(w, h) * 0.14;
    return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
  }
  if (shape === 'circle') {
    const rx = w / 2;
    const ry = h / 2;
    return `M${rx} 0 A${rx} ${ry} 0 1 0 ${rx} ${h} A${rx} ${ry} 0 1 0 ${rx} 0 Z`;
  }
  if (shape === 'pill') {
    const r = Math.min(w, h) / 2;
    return `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
  }
  if (shape === 'arch') {
    const r = Math.min(w / 2, h * 0.48);
    return `M0 ${h} L0 ${r} A${w / 2} ${r} 0 0 1 ${w} ${r} L${w} ${h} Z`;
  }
  if (shape === 'diamond') {
    return `M${w / 2} 0 L${w} ${h / 2} L${w / 2} ${h} L0 ${h / 2} Z`;
  }
  if (shape === 'hexagon') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w * 0.49;
    const ry = h * 0.49;
    const pts: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      pts.push(
        `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rx).toFixed(2)} ${(cy + Math.sin(a) * ry).toFixed(2)}`
      );
    }
    return `${pts.join(' ')} Z`;
  }
  if (shape === 'star') {
    const cx = w / 2;
    const cy = h / 2;
    const outerR = Math.min(w, h) * 0.49;
    const innerR = outerR * 0.43;
    const pts: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(
        `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`
      );
    }
    return `${pts.join(' ')} Z`;
  }
  // Heart
  const topY = h * 0.28;
  return `M${w / 2} ${h * 0.94} C${w * 0.12} ${h * 0.68} 0 ${h * 0.42} 0 ${topY} C0 ${h * 0.08} ${w * 0.2} 0 ${w * 0.34} 0 C${w * 0.43} 0 ${w * 0.48} ${h * 0.08} ${w / 2} ${h * 0.17} C${w * 0.52} ${h * 0.08} ${w * 0.57} 0 ${w * 0.66} 0 C${w * 0.8} 0 ${w} ${h * 0.08} ${w} ${topY} C${w} ${h * 0.42} ${w * 0.88} ${h * 0.68} ${w / 2} ${h * 0.94} Z`;
}

function getTargetDimensions(
  shape: PhotoFrameShape,
  aspect: PhotoCropAspect,
  naturalW: number,
  naturalH: number,
  maxSize: number
): { outW: number; outH: number } {
  const ratio = getPhotoFrameAspectRatio(shape, aspect, naturalW, naturalH);
  if (ratio >= 1) {
    return { outW: maxSize, outH: Math.max(120, Math.round(maxSize / ratio)) };
  }
  return { outW: Math.max(120, Math.round(maxSize * ratio)), outH: maxSize };
}

/**
 * Generates a Canva-style empty Photo Frame placeholder (sky + sun + rolling hills)
 * clipped cleanly into the chosen geometric frame shape.
 */
export function renderEmptyPhotoFrameDataUrl(
  shape: Exclude<PhotoFrameShape, 'none'>,
  maxSize = 420
): string {
  const { outW, outH } = getTargetDimensions(shape, 'auto', 1, 1, maxSize);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  drawShapeClipPath(ctx, shape, outW, outH);
  ctx.clip();

  // Soft sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, outH * 0.72);
  sky.addColorStop(0, '#bae6fd');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, outW, outH);

  // Warm sun circle
  ctx.beginPath();
  ctx.arc(outW * 0.72, outH * 0.28, Math.min(outW, outH) * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();

  // Soft cloud
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(outW * 0.32, outH * 0.28, outW * 0.14, outH * 0.055, 0, 0, Math.PI * 2);
  ctx.ellipse(outW * 0.4, outH * 0.25, outW * 0.1, outH * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back hill
  ctx.beginPath();
  ctx.moveTo(0, outH);
  ctx.lineTo(0, outH * 0.68);
  ctx.quadraticCurveTo(outW * 0.3, outH * 0.44, outW * 0.65, outH * 0.68);
  ctx.quadraticCurveTo(outW * 0.85, outH * 0.8, outW, outH * 0.64);
  ctx.lineTo(outW, outH);
  ctx.closePath();
  ctx.fillStyle = '#86efac';
  ctx.fill();

  // Front hill
  ctx.beginPath();
  ctx.moveTo(0, outH);
  ctx.lineTo(0, outH * 0.78);
  ctx.quadraticCurveTo(outW * 0.52, outH * 0.58, outW, outH * 0.78);
  ctx.lineTo(outW, outH);
  ctx.closePath();
  ctx.fillStyle = '#4ade80';
  ctx.fill();

  ctx.restore();

  // Subtle crisp outline so empty frame edges are always visible on cream canvas
  ctx.save();
  drawShapeClipPath(ctx, shape, outW, outH);
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.18)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL('image/png');
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Renders an uploaded photo cropped, zoomed, panned, and clipped into any PhotoFrameShape
 * at high resolution so Fabric.js selection, rotation, and 300 DPI export work seamlessly!
 */
export async function renderCroppedPhotoDataUrl(
  sourceDataUrl: string,
  state: PhotoFrameState,
  maxSize = 900
): Promise<string> {
  const img = await loadImageElement(sourceDataUrl);
  const { outW, outH } = getTargetDimensions(
    state.shape,
    state.aspect,
    img.naturalWidth || img.width || 600,
    img.naturalHeight || img.height || 600,
    maxSize
  );

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceDataUrl;

  ctx.save();
  drawShapeClipPath(ctx, state.shape, outW, outH);
  ctx.clip();

  const natW = img.naturalWidth || img.width || outW;
  const natH = img.naturalHeight || img.height || outH;
  const zoom = Math.max(1, Math.min(3, state.zoom || 1));
  const coverScale = Math.max(outW / natW, outH / natH) * zoom;

  const drawW = natW * coverScale;
  const drawH = natH * coverScale;
  const maxPanX = Math.max(0, (drawW - outW) / 2);
  const maxPanY = Math.max(0, (drawH - outH) / 2);

  const clampedPanX = Math.max(-100, Math.min(100, state.panX || 0));
  const clampedPanY = Math.max(-100, Math.min(100, state.panY || 0));

  const offsetX = (clampedPanX / 100) * maxPanX;
  const offsetY = (clampedPanY / 100) * maxPanY;

  const dx = (outW - drawW) / 2 + offsetX;
  const dy = (outH - drawH) / 2 + offsetY;

  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
