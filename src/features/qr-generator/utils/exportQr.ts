'use client';

import type { ExportFormat, QrStyleConfig } from '../types';
import { buildQrOptions } from './qrOptions';
import { renderImageQrToCanvas } from './renderImageQr';

export interface ExportResult {
  blobUrl: string;
  filename: string;
}

const PNG_EXPORT_SIZE = 2048;
const VECTOR_SVG_SIZE = 1024;
const VECTOR_SVG_MARGIN = 32;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function loadSvgAsImage(svgBlob: Blob, size: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(svgBlob);
    const img = new Image(size, size);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates raw vector SVG Blob directly (instant, ~10ms, zero double-rasterization).
 */
async function buildRawQrSvgBlob(
  payload: string,
  style: QrStyleConfig
): Promise<Blob> {
  const { default: QRCodeStylingLib } = await import('qr-code-styling');
  const exportInstance = new QRCodeStylingLib(
    buildQrOptions(payload, style, VECTOR_SVG_SIZE, VECTOR_SVG_MARGIN)
  );

  const rawBlob = await exportInstance.getRawData('svg');
  if (!rawBlob || !(rawBlob instanceof Blob)) {
    throw new Error('Failed to generate SVG data.');
  }
  return rawBlob;
}

/**
 * Rasterizes the vector SVG directly onto a 2048x2048 canvas in a single pass (~30ms)
 * for razor-sharp PNG and PDF output.
 */
async function buildFramedHighResCanvas(
  payload: string,
  style: QrStyleConfig
): Promise<HTMLCanvasElement> {
  const qrSize = PNG_EXPORT_SIZE;

  // Source QR image (either Artistic Image QR rendered natively at 2048px or Vector SVG)
  let sourceDrawable: CanvasImageSource;
  if (style.imageQrDataUrl) {
    const qrCanvas = document.createElement('canvas');
    await renderImageQrToCanvas(qrCanvas, payload, style, qrSize);
    sourceDrawable = qrCanvas;
  } else {
    const svgBlob = await buildRawQrSvgBlob(payload, style);
    sourceDrawable = await loadSvgAsImage(svgBlob, qrSize);
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (style.frameStyle === 'none') {
    canvas.width = qrSize;
    canvas.height = qrSize;
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(0, 0, qrSize, qrSize);
    ctx.drawImage(sourceDrawable, 0, 0, qrSize, qrSize);
    return canvas;
  }

  const padding = 112;
  const bannerHeight = 296;
  const totalWidth = qrSize + padding * 2;
  const totalHeight = qrSize + padding * 2 + bannerHeight;

  canvas.width = totalWidth;
  canvas.height = totalHeight;

  // Outer frame container
  drawRoundedRect(ctx, 0, 0, totalWidth, totalHeight, 96);
  ctx.fillStyle = style.frameColor;
  ctx.fill();

  const label = (style.frameText.trim() || 'SCAN ME').toUpperCase();
  const qrY = style.frameStyle === 'top' ? padding + bannerHeight : padding;
  const textY =
    style.frameStyle === 'top'
      ? padding + bannerHeight / 2 + 12
      : padding + qrSize + bannerHeight / 2 + 24;

  // Inner QR card background
  drawRoundedRect(ctx, padding, qrY, qrSize, qrSize, 56);
  ctx.fillStyle = style.backgroundColor;
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, padding, qrY, qrSize, qrSize, 56);
  ctx.clip();
  ctx.drawImage(sourceDrawable, padding, qrY, qrSize, qrSize);
  ctx.restore();

  // Crisp CTA Label
  ctx.fillStyle = style.frameTextColor;
  ctx.font = '800 116px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, totalWidth / 2, textY, totalWidth - padding * 2);

  return canvas;
}

/**
 * Generates a crisp 1024x1024 vector SVG Blob, optionally wrapped in a vector CTA frame.
 */
async function buildVectorSvgBlob(
  payload: string,
  style: QrStyleConfig
): Promise<Blob> {
  if (style.imageQrDataUrl) {
    const canvas = await buildFramedHighResCanvas(payload, style);
    const pngDataUrl = canvas.toDataURL('image/png', 1.0);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">
  <image href="${pngDataUrl}" width="${canvas.width}" height="${canvas.height}" />
</svg>`;
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  const rawBlob = await buildRawQrSvgBlob(payload, style);

  if (style.frameStyle === 'none') {
    return rawBlob;
  }

  const innerSvgText = await rawBlob.text();
  const qrSize = VECTOR_SVG_SIZE;
  const padding = 56;
  const bannerHeight = 148;
  const totalWidth = qrSize + padding * 2;
  const totalHeight = qrSize + padding * 2 + bannerHeight;
  const qrY = style.frameStyle === 'top' ? padding + bannerHeight : padding;
  const textY =
    style.frameStyle === 'top'
      ? padding + bannerHeight / 2 + 20
      : padding + qrSize + bannerHeight / 2 + 24;
  const label = escapeXml((style.frameText.trim() || 'SCAN ME').toUpperCase());

  const cleanedInner = innerSvgText.replace(/<\?xml[^>]*\?>/i, '');
  const wrappedSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}">
  <rect width="${totalWidth}" height="${totalHeight}" rx="48" fill="${style.frameColor}" />
  <rect x="${padding}" y="${qrY}" width="${qrSize}" height="${qrSize}" rx="28" fill="${style.backgroundColor}" />
  <svg x="${padding}" y="${qrY}" width="${qrSize}" height="${qrSize}" viewBox="0 0 ${qrSize} ${qrSize}">
    ${cleanedInner}
  </svg>
  <text x="${totalWidth / 2}" y="${textY}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="58" fill="${style.frameTextColor}">${label}</text>
</svg>`;

  return new Blob([wrappedSvg], { type: 'image/svg+xml;charset=utf-8' });
}

/**
 * Fast single-pass export (2048px PNG/PDF, 1024px Vector SVG).
 */
export async function generateExportFile(
  payload: string,
  style: QrStyleConfig,
  format: ExportFormat,
  baseFilename = 'scanme-qr-code'
): Promise<ExportResult> {
  if (format === 'svg') {
    const svgBlob = await buildVectorSvgBlob(payload, style);
    return {
      blobUrl: URL.createObjectURL(svgBlob),
      filename: `${baseFilename}.svg`,
    };
  }

  const canvas = await buildFramedHighResCanvas(payload, style);

  if (format === 'png') {
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode PNG blob.'));
        },
        'image/png',
        1.0
      );
    });
    return {
      blobUrl: URL.createObjectURL(pngBlob),
      filename: `${baseFilename}.png`,
    };
  }

  // PDF Export: flatten onto solid white RGB canvas (no alpha channel) and embed high-quality JPEG
  // to avoid jsPDF RGBA/PNG sMask stream corruption on large canvases.
  const { jsPDF } = await import('jspdf');
  const maxPdfPx = 1400;
  const pdfScale = Math.min(1, maxPdfPx / Math.max(canvas.width, canvas.height));
  const pdfCanvas = document.createElement('canvas');
  pdfCanvas.width = Math.max(1, Math.round(canvas.width * pdfScale));
  pdfCanvas.height = Math.max(1, Math.round(canvas.height * pdfScale));
  const pdfCtx = pdfCanvas.getContext('2d');
  if (!pdfCtx) {
    throw new Error('Canvas 2D context unavailable for PDF export.');
  }
  pdfCtx.fillStyle = '#ffffff';
  pdfCtx.fillRect(0, 0, pdfCanvas.width, pdfCanvas.height);
  pdfCtx.imageSmoothingEnabled = true;
  pdfCtx.imageSmoothingQuality = 'high';
  pdfCtx.drawImage(canvas, 0, 0, pdfCanvas.width, pdfCanvas.height);

  const jpegDataUrl = pdfCanvas.toDataURL('image/jpeg', 0.96);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const aspect = pdfCanvas.height / pdfCanvas.width;
  const targetWidth = 110;
  const targetHeight = targetWidth * aspect;
  const x = (pageWidth - targetWidth) / 2;
  const y = (pageHeight - targetHeight) / 2;

  pdf.addImage(jpegDataUrl, 'JPEG', x, y, targetWidth, targetHeight);
  const pdfBuffer = pdf.output('arraybuffer');
  const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });

  return {
    blobUrl: URL.createObjectURL(pdfBlob),
    filename: `${baseFilename}.pdf`,
  };
}

export function triggerBrowserDownload(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
