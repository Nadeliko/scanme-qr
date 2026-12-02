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
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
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
 * Rasterizes the vector SVG (or Artistic Image QR) directly onto a high-res canvas
 * with full support for all 9 print-ready frame styles, subtitles, radius & border width.
 */
async function buildFramedHighResCanvas(
  payload: string,
  style: QrStyleConfig,
  qrSize = PNG_EXPORT_SIZE
): Promise<HTMLCanvasElement> {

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

  const scale = qrSize / 256; // 8x preview scale
  const label = (style.frameText.trim() || 'SCAN ME').toUpperCase();
  const sub = style.frameSubtitle?.trim() || '';
  const radius = Math.round((style.frameRadius ?? 20) * scale);
  const innerRadius = Math.max(24, radius - Math.round(6 * scale));
  const bw = Math.round((style.frameBorderWidth ?? 4) * scale);
  const accent = style.frameAccentColor || '#ffffff';
  const padding = Math.round(14 * scale); // 112px
  const titleFont = '800 108px Inter, system-ui, -apple-system, sans-serif';
  const subFont = '600 68px Inter, system-ui, -apple-system, sans-serif';

  const drawQrAt = (x: number, y: number, r: number) => {
    drawRoundedRect(ctx, x, y, qrSize, qrSize, r);
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
    ctx.save();
    drawRoundedRect(ctx, x, y, qrSize, qrSize, r);
    ctx.clip();
    ctx.drawImage(sourceDrawable, x, y, qrSize, qrSize);
    ctx.restore();
  };

  const drawCaption = (
    cx: number,
    cy: number,
    color: string,
    maxWidth: number
  ) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = titleFont;
    if (sub) {
      ctx.fillText(label, cx, cy - 42, maxWidth);
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.font = subFont;
      ctx.fillText(sub, cx, cy + 56, maxWidth);
      ctx.restore();
    } else {
      ctx.fillText(label, cx, cy, maxWidth);
    }
  };

  const fs = style.frameStyle;

  if (fs === 'top' || fs === 'bottom') {
    const bannerH = sub ? 340 : 272;
    const totalW = qrSize + padding * 2;
    const totalH = qrSize + padding * 2 + bannerH;
    canvas.width = totalW;
    canvas.height = totalH;

    drawRoundedRect(ctx, 0, 0, totalW, totalH, radius);
    ctx.fillStyle = style.frameColor;
    ctx.fill();

    const qrY = fs === 'top' ? padding + bannerH : padding;
    const textY =
      fs === 'top'
        ? padding + bannerH / 2 - 8
        : padding + qrSize + bannerH / 2 + 12;

    drawQrAt(padding, qrY, innerRadius);
    drawCaption(totalW / 2, textY, style.frameTextColor, totalW - padding * 2);
    return canvas;
  }

  if (fs === 'card' || fs === 'double') {
    const inset = fs === 'double' ? 40 : 0;
    const bannerH = sub ? 350 : 270;
    const totalW = qrSize + (padding + bw + inset) * 2;
    const totalH = qrSize + (padding + bw + inset) * 2 + bannerH;
    canvas.width = totalW;
    canvas.height = totalH;

    drawRoundedRect(ctx, bw / 2, bw / 2, totalW - bw, totalH - bw, radius);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.lineWidth = bw;
    ctx.strokeStyle = style.frameColor;
    ctx.stroke();

    if (fs === 'double') {
      const innerOff = bw + 28;
      drawRoundedRect(
        ctx,
        innerOff,
        innerOff,
        totalW - innerOff * 2,
        totalH - innerOff * 2,
        Math.max(16, radius - 36)
      );
      ctx.lineWidth = 12;
      ctx.strokeStyle = style.frameColor;
      ctx.stroke();
    }

    const qrX = padding + bw + inset;
    const qrY = padding + bw + inset;
    drawQrAt(qrX, qrY, innerRadius);
    drawCaption(
      totalW / 2,
      qrY + qrSize + bannerH / 2 + 16,
      style.frameTextColor,
      totalW - qrX * 2
    );
    return canvas;
  }

  if (fs === 'badge-top') {
    const topBarH = 220;
    const bottomH = sub ? 180 : 40;
    const totalW = qrSize + (padding + bw) * 2;
    const totalH = qrSize + (padding + bw) * 2 + topBarH + bottomH;
    canvas.width = totalW;
    canvas.height = totalH;

    drawRoundedRect(ctx, bw / 2, bw / 2, totalW - bw, totalH - bw, radius);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.lineWidth = bw;
    ctx.strokeStyle = style.frameColor;
    ctx.stroke();

    // Top pill badge
    ctx.font = '800 88px Inter, system-ui, sans-serif';
    const measured = Math.min(totalW - padding * 2, ctx.measureText(label).width + 220);
    const pillW = Math.max(560, measured);
    const pillH = 148;
    const pillX = (totalW - pillW) / 2;
    const pillY = bw + padding - 16;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = style.frameColor;
    ctx.fill();

    ctx.fillStyle = style.frameTextColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, totalW / 2, pillY + pillH / 2 + 4, pillW - 80);

    const qrX = padding + bw;
    const qrY = bw + padding + topBarH;
    drawQrAt(qrX, qrY, innerRadius);

    if (sub) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = style.frameColor;
      ctx.font = subFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub, totalW / 2, qrY + qrSize + bottomH / 2 + 12, totalW - padding * 2);
      ctx.restore();
    }
    return canvas;
  }

  if (fs === 'polaroid') {
    const topStripH = 72;
    const bottomH = sub ? 440 : 350;
    const borderW = Math.max(16, Math.round(bw / 2));
    const totalW = qrSize + (padding + borderW) * 2;
    const totalH = topStripH + qrSize + padding * 2 + bottomH + borderW * 2;
    canvas.width = totalW;
    canvas.height = totalH;

    ctx.save();
    drawRoundedRect(ctx, 0, 0, totalW, totalH, radius);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.fillStyle = style.frameColor;
    ctx.fillRect(0, 0, totalW, topStripH);
    ctx.restore();

    drawRoundedRect(ctx, borderW / 2, borderW / 2, totalW - borderW, totalH - borderW, radius);
    ctx.lineWidth = borderW;
    ctx.strokeStyle = style.frameColor;
    ctx.stroke();

    const qrX = padding + borderW;
    const qrY = topStripH + padding;
    drawQrAt(qrX, qrY, innerRadius);

    // Subtle center divider
    const divY = qrY + qrSize + 88;
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawRoundedRect(ctx, totalW / 2 - 190, divY, 380, 16, 8);
    ctx.fillStyle = style.frameColor;
    ctx.fill();
    ctx.restore();

    drawCaption(
      totalW / 2,
      divY + (bottomH - 88) / 2 + 24,
      style.frameTextColor,
      totalW - padding * 2
    );
    return canvas;
  }

  if (fs === 'phone') {
    const phoneRadius = Math.max(192, radius + 48);
    const sidePad = 88;
    const screenPad = 64;
    const topNotchH = 148;
    const bottomCtaH = sub ? 320 : 240;
    const totalW = qrSize + (sidePad + screenPad) * 2;
    const totalH = topNotchH + qrSize + screenPad * 2 + bottomCtaH;
    canvas.width = totalW;
    canvas.height = totalH;

    drawRoundedRect(ctx, 0, 0, totalW, totalH, phoneRadius);
    ctx.fillStyle = style.frameColor;
    ctx.fill();

    // Speaker notch
    ctx.save();
    ctx.globalAlpha = 0.35;
    drawRoundedRect(ctx, totalW / 2 - 220, 56, 440, 36, 18);
    ctx.fillStyle = style.frameTextColor;
    ctx.fill();
    ctx.restore();

    // Inner screen
    const screenSize = qrSize + screenPad * 2;
    drawRoundedRect(
      ctx,
      sidePad,
      topNotchH,
      screenSize,
      screenSize,
      Math.max(88, innerRadius)
    );
    ctx.fillStyle = accent;
    ctx.fill();

    drawQrAt(sidePad + screenPad, topNotchH + screenPad, Math.max(48, innerRadius - 24));
    drawCaption(
      totalW / 2,
      topNotchH + screenSize + bottomCtaH / 2,
      style.frameTextColor,
      totalW - sidePad * 2
    );
    return canvas;
  }

  // Ticket frame ('ticket')
  const bottomH = sub ? 410 : 330;
  const totalW = qrSize + (padding + bw) * 2;
  const totalH = qrSize + (padding + bw) * 2 + bottomH;
  canvas.width = totalW;
  canvas.height = totalH;

  drawRoundedRect(ctx, bw / 2, bw / 2, totalW - bw, totalH - bw, radius);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = bw;
  ctx.strokeStyle = style.frameColor;
  ctx.stroke();

  const qrX = padding + bw;
  const qrY = padding + bw;
  drawQrAt(qrX, qrY, innerRadius);

  const dashY = qrY + qrSize + 84;
  ctx.save();
  ctx.strokeStyle = style.frameColor;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 14;
  ctx.setLineDash([42, 32]);
  ctx.beginPath();
  ctx.moveTo(bw + 64, dashY);
  ctx.lineTo(totalW - bw - 64, dashY);
  ctx.stroke();
  ctx.restore();

  // Semicircular ticket side punches
  ctx.save();
  ctx.fillStyle = style.frameColor;
  ctx.beginPath();
  ctx.arc(0, dashY, 72, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(totalW, dashY, 72, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.fill();
  ctx.restore();

  drawCaption(
    totalW / 2,
    dashY + (totalH - dashY - bw) / 2,
    style.frameTextColor,
    totalW - padding * 2
  );
  return canvas;
}

/**
 * Generates a crisp 1024px vector SVG Blob (or embeds high-res canvas when Artistic Image QR
 * or complex frame styles are active).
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
  const cleanedInner = innerSvgText.replace(/<\?xml[^>]*\?>/i, '');
  const qrSize = VECTOR_SVG_SIZE;
  const s = qrSize / 256; // 4x preview scale
  const padding = Math.round(14 * s); // 56
  const radius = Math.round((style.frameRadius ?? 20) * s);
  const innerRadius = Math.max(12, radius - Math.round(6 * s));
  const bw = Math.round((style.frameBorderWidth ?? 4) * s);
  const accent = style.frameAccentColor || '#ffffff';
  const label = escapeXml((style.frameText.trim() || 'SCAN ME').toUpperCase());
  const sub = style.frameSubtitle?.trim()
    ? escapeXml(style.frameSubtitle.trim())
    : '';

  const renderSvgText = (cx: number, cy: number, color: string) =>
    sub
      ? `<text x="${cx}" y="${cy - 14}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="54" fill="${color}">${label}</text>
  <text x="${cx}" y="${cy + 36}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="600" font-size="34" fill="${color}" opacity="0.8">${sub}</text>`
      : `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="54" fill="${color}">${label}</text>`;

  const fs = style.frameStyle;

  if (fs === 'top' || fs === 'bottom') {
    const bannerH = sub ? 170 : 136;
    const totalW = qrSize + padding * 2;
    const totalH = qrSize + padding * 2 + bannerH;
    const qrY = fs === 'top' ? padding + bannerH : padding;
    const textY =
      fs === 'top'
        ? padding + bannerH / 2
        : padding + qrSize + bannerH / 2 + 8;

    const wrappedSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <rect width="${totalW}" height="${totalH}" rx="${radius}" fill="${style.frameColor}" />
  <rect x="${padding}" y="${qrY}" width="${qrSize}" height="${qrSize}" rx="${innerRadius}" fill="${style.backgroundColor}" />
  <svg x="${padding}" y="${qrY}" width="${qrSize}" height="${qrSize}" viewBox="0 0 ${qrSize} ${qrSize}">${cleanedInner}</svg>
  ${renderSvgText(totalW / 2, textY, style.frameTextColor)}
</svg>`;
    return new Blob([wrappedSvg], { type: 'image/svg+xml;charset=utf-8' });
  }

  // Vector SVG for card / double / badge-top / polaroid / phone / ticket
  const bannerH = sub ? 175 : 135;
  const inset = fs === 'double' ? 20 : 0;
  const topExtra = fs === 'badge-top' ? 110 : fs === 'phone' ? 74 : fs === 'polaroid' ? 36 : 0;
  const bottomExtra = fs === 'badge-top' ? (sub ? 90 : 20) : bannerH;
  const totalW = qrSize + (padding + bw + inset) * 2;
  const totalH = qrSize + (padding + bw + inset) * 2 + topExtra + bottomExtra;
  const qrX = padding + bw + inset;
  const qrY = padding + bw + inset + topExtra;
  const bgFill = fs === 'phone' ? style.frameColor : accent;
  const strokeAttr =
    fs === 'phone'
      ? ''
      : `stroke="${style.frameColor}" stroke-width="${bw}"`;

  let extraDecor = '';
  if (fs === 'double') {
    const off = bw + 14;
    extraDecor += `<rect x="${off}" y="${off}" width="${totalW - off * 2}" height="${totalH - off * 2}" rx="${Math.max(8, radius - 18)}" fill="none" stroke="${style.frameColor}" stroke-width="6" />`;
  } else if (fs === 'badge-top') {
    const pillW = Math.min(totalW - padding * 2, Math.max(320, label.length * 36 + 100));
    const pillH = 74;
    const pillX = (totalW - pillW) / 2;
    const pillY = bw + padding - 8;
    extraDecor += `<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${style.frameColor}" />
    <text x="${totalW / 2}" y="${pillY + pillH / 2 + 15}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="44" fill="${style.frameTextColor}">${label}</text>`;
  } else if (fs === 'phone') {
    extraDecor += `<rect x="${totalW / 2 - 110}" y="28" width="220" height="18" rx="9" fill="${style.frameTextColor}" opacity="0.35" />`;
  } else if (fs === 'ticket') {
    const dashY = qrY + qrSize + 42;
    extraDecor += `<line x1="${bw + 32}" y1="${dashY}" x2="${totalW - bw - 32}" y2="${dashY}" stroke="${style.frameColor}" stroke-width="7" stroke-dasharray="21 16" opacity="0.45" />
    <circle cx="0" cy="${dashY}" r="36" fill="${style.frameColor}" />
    <circle cx="${totalW}" cy="${dashY}" r="36" fill="${style.frameColor}" />`;
  } else if (fs === 'polaroid') {
    extraDecor += `<rect x="${bw / 2}" y="${bw / 2}" width="${totalW - bw}" height="36" fill="${style.frameColor}" />`;
  }

  const captionBlock =
    fs === 'badge-top'
      ? sub
        ? `<text x="${totalW / 2}" y="${qrY + qrSize + bottomExtra / 2 + 12}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="600" font-size="34" fill="${style.frameColor}" opacity="0.85">${sub}</text>`
        : ''
      : renderSvgText(
          totalW / 2,
          qrY + qrSize + bottomExtra / 2 + 12,
          style.frameTextColor
        );

  const wrappedSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <rect x="${bw / 2}" y="${bw / 2}" width="${totalW - bw}" height="${totalH - bw}" rx="${radius}" fill="${bgFill}" ${strokeAttr} />
  ${extraDecor}
  <rect x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" rx="${innerRadius}" fill="${style.backgroundColor}" />
  <svg x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" viewBox="0 0 ${qrSize} ${qrSize}">${cleanedInner}</svg>
  ${captionBlock}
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
  baseFilename = 'qreating-qr-code'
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

export async function renderQrToDataUrl(
  payload: string,
  style: QrStyleConfig,
  size = 1024
): Promise<string> {
  const canvas = await buildFramedHighResCanvas(payload, style, size);
  return canvas.toDataURL('image/png');
}

export function triggerBrowserDownload(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
