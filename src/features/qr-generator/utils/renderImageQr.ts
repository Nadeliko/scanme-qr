'use client';

import qrcode from 'qrcode-generator';
import type {
  CornerDotType,
  CornerSquareType,
  DotType,
} from 'qr-code-styling';
import { DEFAULT_QR_FALLBACK_URL } from '../constants';
import type { ContrastReport, QrStyleConfig } from '../types';
import { encodeUtf8ForQr } from './qrOptions';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isFinderCore(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isFinderSeparator(row: number, col: number, count: number): boolean {
  if (isFinderCore(row, col, count)) return false;
  const nearTopLeft = row <= 7 && col <= 7;
  const nearTopRight = row <= 7 && col >= count - 8;
  const nearBottomLeft = row >= count - 8 && col <= 7;
  return nearTopLeft || nearTopRight || nearBottomLeft;
}

function isTimingPattern(row: number, col: number, count: number): boolean {
  if (isFinderCore(row, col, count) || isFinderSeparator(row, col, count)) {
    return false;
  }
  return row === 6 || col === 6;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;
  const imgRatio = imgW / imgH;
  const boxRatio = width / height;

  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (imgRatio > boxRatio) {
    sw = sh * boxRatio;
    sx = (imgW - sw) / 2;
  } else {
    sh = sw / boxRatio;
    sy = (imgH - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
}

function drawCustomRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: [number, number, number, number]
): void {
  const maxR = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = radii.map((r) => Math.min(Math.max(0, r), maxR));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  drawCustomRoundedRect(ctx, x, y, w, h, [r, r, r, r]);
}

/**
 * Draws a single QR data module matching the user's selected Dot Style (100% parity with Shapes & Eyes).
 */
function drawStyledDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  dotType: DotType
): void {
  switch (dotType) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      return;
    case 'dots':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    case 'rounded':
      drawRoundedRectPath(ctx, x, y, size, size, size * 0.28);
      ctx.fill();
      return;
    case 'extra-rounded':
      drawRoundedRectPath(ctx, x, y, size, size, size * 0.44);
      ctx.fill();
      return;
    case 'classy':
      drawCustomRoundedRect(ctx, x, y, size, size, [
        size * 0.45,
        0,
        size * 0.45,
        0,
      ]);
      ctx.fill();
      return;
    case 'classy-rounded':
      drawCustomRoundedRect(ctx, x, y, size, size, [
        size * 0.48,
        size * 0.16,
        size * 0.48,
        size * 0.16,
      ]);
      ctx.fill();
      return;
  }
}

/**
 * Draws either a square, extra-rounded square, or circle shape for Finder Eye layers.
 */
function drawEyeLayerShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  shape: CornerSquareType | CornerDotType
): void {
  if (shape === 'dot') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (shape === 'square') {
    ctx.fillRect(x, y, size, size);
    return;
  }
  // extra-rounded
  drawRoundedRectPath(ctx, x, y, size, size, size * 0.26);
  ctx.fill();
}

function sampleCellLuminance(
  imageData: Uint8ClampedArray,
  canvasWidth: number,
  x: number,
  y: number,
  cellSize: number
): number {
  const cx = Math.min(canvasWidth - 1, Math.max(0, Math.round(x + cellSize / 2)));
  const cy = Math.min(canvasWidth - 1, Math.max(0, Math.round(y + cellSize / 2)));
  const offset = (cy * canvasWidth + cx) * 4;
  const r = imageData[offset] ?? 128;
  const g = imageData[offset + 1] ?? 128;
  const b = imageData[offset + 2] ?? 128;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Draws a scannable continuous 7x7 Finder Eye respecting Shapes & Eyes
 * (`cornerSquareType`, `cornerDotType`) 100%.
 */
function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  cellSize: number,
  fgColor: string,
  bgColor: string,
  cornerSquareType: CornerSquareType,
  cornerDotType: CornerDotType
): void {
  const outer = cellSize * 7;
  const middle = cellSize * 5;
  const inner = cellSize * 3;

  ctx.save();

  // Quiet-zone halo
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = bgColor;
  drawEyeLayerShape(
    ctx,
    originX - cellSize * 0.42,
    originY - cellSize * 0.42,
    outer + cellSize * 0.84,
    cornerSquareType
  );

  // Outer 7x7 ring
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = fgColor;
  drawEyeLayerShape(ctx, originX, originY, outer, cornerSquareType);

  // Middle 5x5 cutout
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = bgColor;
  drawEyeLayerShape(
    ctx,
    originX + cellSize,
    originY + cellSize,
    middle,
    cornerSquareType
  );

  // Inner 3x3 center dot
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = fgColor;
  drawEyeLayerShape(
    ctx,
    originX + cellSize * 2,
    originY + cellSize * 2,
    inner,
    cornerDotType
  );

  ctx.restore();
}

function srgbChannelToLinear(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928
    ? srgb / 12.92
    : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

async function drawCenterLogo(
  ctx: CanvasRenderingContext2D,
  canvasSize: number,
  gridSize: number,
  style: QrStyleConfig,
  bgColor: string
): Promise<void> {
  if (!style.logoDataUrl) return;
  try {
    const logoImg = await loadImage(style.logoDataUrl);
    // Keep within ECC-H safe bounds so Artistic Image QR stays scannable
    const logoFraction = Math.min(0.36, Math.max(0.16, style.logoSize || 0.28));
    const maxBox = gridSize * logoFraction;
    const pad = Math.round(((style.logoMargin ?? 6) * canvasSize) / 240);

    const imgW = logoImg.naturalWidth || logoImg.width || 1;
    const imgH = logoImg.naturalHeight || logoImg.height || 1;
    const ratio = imgW / imgH;

    let drawW = maxBox;
    let drawH = maxBox;
    if (ratio > 1) {
      drawH = maxBox / ratio;
    } else if (ratio < 1) {
      drawW = maxBox * ratio;
    }

    const boxW = drawW + pad * 2;
    const boxH = drawH + pad * 2;
    const boxX = (canvasSize - boxW) / 2;
    const boxY = (canvasSize - boxH) / 2;
    const radius = Math.min(boxW, boxH) * 0.22;

    ctx.save();
    if (style.logoHideDots) {
      ctx.fillStyle = bgColor || '#ffffff';
      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, radius);
      ctx.fill();
    }

    const imgX = (canvasSize - drawW) / 2;
    const imgY = (canvasSize - drawH) / 2;
    drawRoundedRectPath(
      ctx,
      imgX,
      imgY,
      drawW,
      drawH,
      Math.max(4, radius - pad * 0.4)
    );
    ctx.clip();
    ctx.drawImage(logoImg, imgX, imgY, drawW, drawH);
    ctx.restore();
  } catch {
    // Ignore failed logo load and keep QR intact
  }
}

function measureRenderedModuleContrast(
  ctx: CanvasRenderingContext2D,
  size: number,
  qr: ReturnType<typeof qrcode>,
  gridOffset: number,
  cellSize: number
): ContrastReport {
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const count = qr.getModuleCount();

  let darkLumSum = 0;
  let darkCount = 0;
  let lightLumSum = 0;
  let lightCount = 0;

  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      const cx = Math.min(
        size - 1,
        Math.max(0, Math.round(gridOffset + (c + 0.5) * cellSize))
      );
      const cy = Math.min(
        size - 1,
        Math.max(0, Math.round(gridOffset + (r + 0.5) * cellSize))
      );
      const offset = (cy * size + cx) * 4;
      const lum =
        0.2126 * srgbChannelToLinear(pixels[offset] ?? 0) +
        0.7152 * srgbChannelToLinear(pixels[offset + 1] ?? 0) +
        0.0722 * srgbChannelToLinear(pixels[offset + 2] ?? 0);

      if (qr.isDark(r, c)) {
        darkLumSum += lum;
        darkCount += 1;
      } else {
        lightLumSum += lum;
        lightCount += 1;
      }
    }
  }

  const avgDarkLum = darkCount > 0 ? darkLumSum / darkCount : 0;
  const avgLightLum = lightCount > 0 ? lightLumSum / lightCount : 1;
  const lighter = Math.max(avgDarkLum, avgLightLum);
  const darker = Math.min(avgDarkLum, avgLightLum);
  const ratio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
  const isInverted = avgDarkLum > avgLightLum;

  const level =
    ratio >= 4.5 && !isInverted
      ? 'excellent'
      : ratio >= 2.8
        ? 'caution'
        : 'poor';

  return {
    ratio,
    level,
    isInverted,
    fgLuminance: avgDarkLum,
    bgLuminance: avgLightLum,
  };
}

/**
 * Renders an Artistic Image / Logo QR Code (Content-Aware Adaptive Halftone or Logo-Mask mode)
 * with 100% support for Shapes & Eyes (`dotType`, `cornerSquareType`, `cornerDotType`) and
 * returns the real measured pixel contrast report.
 */
export async function renderImageQrToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  style: QrStyleConfig,
  size: number
): Promise<ContrastReport | null> {
  if (!style.imageQrDataUrl) return null;

  const rawData = payload || DEFAULT_QR_FALLBACK_URL;
  const { encoded } = encodeUtf8ForQr(rawData);

  const qr = qrcode(0, 'H');
  qr.addData(encoded, 'Byte');
  qr.make();

  const moduleCount = qr.getModuleCount();
  const quietModules = 2;
  const totalModules = moduleCount + quietModules * 2;
  const cellSize = size / totalModules;
  const gridOffset = quietModules * cellSize;
  const gridSize = moduleCount * cellSize;

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const img = await loadImage(style.imageQrDataUrl);
  const strength = Math.min(1, Math.max(0.55, style.imageQrStrength ?? 0.82));
  const bgColor = style.backgroundColor || '#ffffff';
  const fgColor = style.foregroundColor || '#09090b';
  const { dotType, cornerSquareType, cornerDotType } = style;

  // Clean quiet-zone background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  if (style.imageQrMode === 'halftone') {
    // 1. Draw the uploaded photo/logo filling the entire QR grid
    ctx.save();
    drawRoundedRectPath(
      ctx,
      gridOffset,
      gridOffset,
      gridSize,
      gridSize,
      cellSize * 1.1
    );
    ctx.clip();
    drawCoverImage(ctx, img, gridOffset, gridOffset, gridSize, gridSize);
    ctx.restore();

    const photoPixels = ctx.getImageData(0, 0, size, size).data;

    // 2. Mandatory 1-module white separator cells around all 3 Finder Eyes
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.9;
    for (let r = 0; r < moduleCount; r += 1) {
      for (let c = 0; c < moduleCount; c += 1) {
        if (!isFinderSeparator(r, c, moduleCount)) continue;
        const x = gridOffset + c * cellSize;
        const y = gridOffset + r * cellSize;
        drawRoundedRectPath(ctx, x, y, cellSize, cellSize, cellSize * 0.25);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Content-Aware Adaptive Halftone data modules using the user's selected Dot Style
    const strengthNorm = (strength - 0.55) / 0.45;
    const baseRatio = 0.44 + strengthNorm * 0.24;

    for (let r = 0; r < moduleCount; r += 1) {
      for (let c = 0; c < moduleCount; c += 1) {
        if (isFinderCore(r, c, moduleCount) || isFinderSeparator(r, c, moduleCount)) {
          continue;
        }

        const dark = qr.isDark(r, c);
        const isTiming = isTimingPattern(r, c, moduleCount);
        const cellX = gridOffset + c * cellSize;
        const cellY = gridOffset + r * cellSize;
        const lum = sampleCellLuminance(photoPixels, size, cellX, cellY, cellSize);

        const agrees = (dark && lum < 85) || (!dark && lum > 175);
        const ratio = isTiming
          ? Math.max(baseRatio, 0.7)
          : agrees
            ? Math.max(0.32, baseRatio - 0.14)
            : Math.min(0.76, baseRatio + 0.08);

        const dotSize = cellSize * ratio;
        const dotInset = (cellSize - dotSize) / 2;
        const x = cellX + dotInset;
        const y = cellY + dotInset;

        ctx.save();
        ctx.globalAlpha = isTiming
          ? 0.96
          : agrees
            ? 0.8
            : Math.min(0.98, 0.9 + strengthNorm * 0.08);
        ctx.fillStyle = dark ? '#09090b' : '#ffffff';
        drawStyledDot(ctx, x, y, dotSize, dotType);
        ctx.restore();
      }
    }

    // 4. Draw 3 Finder Eyes respecting Corner Frame Style + Corner Center Style
    drawFinderEye(
      ctx,
      gridOffset,
      gridOffset,
      cellSize,
      '#09090b',
      '#ffffff',
      cornerSquareType,
      cornerDotType
    );
    drawFinderEye(
      ctx,
      gridOffset + (moduleCount - 7) * cellSize,
      gridOffset,
      cellSize,
      '#09090b',
      '#ffffff',
      cornerSquareType,
      cornerDotType
    );
    drawFinderEye(
      ctx,
      gridOffset,
      gridOffset + (moduleCount - 7) * cellSize,
      cellSize,
      '#09090b',
      '#ffffff',
      cornerSquareType,
      cornerDotType
    );

    await drawCenterLogo(ctx, size, gridSize, style, '#ffffff');

    return measureRenderedModuleContrast(ctx, size, qr, gridOffset, cellSize);
  }

  // Mode 2: Logo Mask — QR dots themselves are filled with the uploaded image/logo colors
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return null;

  mctx.fillStyle = '#000000';
  const modulePad = dotType === 'square' ? 0 : cellSize * 0.08;
  const moduleDrawSize = cellSize - modulePad * 2;

  for (let r = 0; r < moduleCount; r += 1) {
    for (let c = 0; c < moduleCount; c += 1) {
      if (isFinderCore(r, c, moduleCount) || isFinderSeparator(r, c, moduleCount)) {
        continue;
      }
      if (!qr.isDark(r, c)) continue;

      const x = gridOffset + c * cellSize + modulePad;
      const y = gridOffset + r * cellSize + modulePad;
      drawStyledDot(mctx, x, y, moduleDrawSize, dotType);
    }
  }

  mctx.globalCompositeOperation = 'source-in';
  drawCoverImage(mctx, img, gridOffset, gridOffset, gridSize, gridSize);

  mctx.globalCompositeOperation = 'source-atop';
  mctx.fillStyle = fgColor;
  mctx.globalAlpha = Math.max(0.22, (strength - 0.5) * 0.8);
  mctx.fillRect(0, 0, size, size);

  ctx.drawImage(maskCanvas, 0, 0);

  drawFinderEye(
    ctx,
    gridOffset,
    gridOffset,
    cellSize,
    fgColor,
    bgColor,
    cornerSquareType,
    cornerDotType
  );
  drawFinderEye(
    ctx,
    gridOffset + (moduleCount - 7) * cellSize,
    gridOffset,
    cellSize,
    fgColor,
    bgColor,
    cornerSquareType,
    cornerDotType
  );
  drawFinderEye(
    ctx,
    gridOffset,
    gridOffset + (moduleCount - 7) * cellSize,
    cellSize,
    fgColor,
    bgColor,
    cornerSquareType,
    cornerDotType
  );

  await drawCenterLogo(ctx, size, gridSize, style, bgColor);

  return measureRenderedModuleContrast(ctx, size, qr, gridOffset, cellSize);
}
