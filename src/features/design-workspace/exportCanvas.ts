'use client';

import type * as fabric from 'fabric';

export type WorkspaceExportMode = 'png-transparent' | 'png-white' | 'pdf';

export interface WorkspaceExportResult {
  blobUrl: string;
  filename: string;
  previewDataUrl: string;
  mode: WorkspaceExportMode;
}

const EXPORT_PADDING = 32;

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64 ?? '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function triggerBlobDownload(blobUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Computes the combined bounding box across all objects currently on the open freeform canvas
 * and exports ONLY that cropped region (+ uniform 32px padding) at crisp 300 DPI.
 * Caps max output dimension at 2400px so mobile browsers never run out of canvas memory,
 * and returns a Blob URL + preview for both automatic & direct-tap download on iOS/Android.
 */
export async function exportWorkspaceCanvas(
  canvas: fabric.Canvas,
  mode: WorkspaceExportMode,
  baseFilename = 'qreating-design'
): Promise<WorkspaceExportResult | null> {
  const objects = canvas.getObjects();
  if (objects.length === 0) return null;

  canvas.discardActiveObject();

  // Save current zoom/pan viewportTransform and temporarily reset to 100% (identity)
  // so bounding boxes & exported 300 DPI images are never clipped or offset!
  const prevVpt = canvas.viewportTransform
    ? ([...canvas.viewportTransform] as fabric.TMat2D)
    : null;
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
  canvas.requestRenderAll();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const obj of objects) {
    obj.setCoords();
    const rect = obj.getBoundingRect();
    minX = Math.min(minX, rect.left);
    minY = Math.min(minY, rect.top);
    maxX = Math.max(maxX, rect.left + rect.width);
    maxY = Math.max(maxY, rect.top + rect.height);
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    if (prevVpt) {
      canvas.setViewportTransform(prevVpt);
      canvas.requestRenderAll();
    }
    return null;
  }

  const left = Math.floor(minX - EXPORT_PADDING);
  const top = Math.floor(minY - EXPORT_PADDING);
  const width = Math.max(64, Math.ceil(maxX - minX + EXPORT_PADDING * 2));
  const height = Math.max(64, Math.ceil(maxY - minY + EXPORT_PADDING * 2));

  // Crisp 3x (300 DPI) capped cleanly at 2400px max edge for mobile GPU safety
  const maxEdge = Math.max(width, height);
  const safeMultiplier = Math.max(1.5, Math.min(3, 2400 / maxEdge));

  const prevBg = canvas.backgroundColor;
  const needsWhiteBg = mode === 'png-white' || mode === 'pdf';

  try {
    if (needsWhiteBg) {
      canvas.backgroundColor = '#ffffff';
      canvas.requestRenderAll();
    }

    const dataUrl = canvas.toDataURL({
      format: 'png',
      left,
      top,
      width,
      height,
      multiplier: safeMultiplier,
    });

    if (mode === 'png-transparent') {
      const blob = dataUrlToBlob(dataUrl);
      const blobUrl = URL.createObjectURL(blob);
      const filename = `${baseFilename}-transparent.png`;
      return { blobUrl, filename, previewDataUrl: dataUrl, mode };
    }

    if (mode === 'png-white') {
      const blob = dataUrlToBlob(dataUrl);
      const blobUrl = URL.createObjectURL(blob);
      const filename = `${baseFilename}.png`;
      return { blobUrl, filename, previewDataUrl: dataUrl, mode };
    }

    // PDF export sized proportionally to the cropped bounding box
    const { jsPDF } = await import('jspdf');
    const pxToMm = 25.4 / 96;
    const pdfW = Math.max(50, Math.round(width * pxToMm * 10) / 10);
    const pdfH = Math.max(50, Math.round(height * pxToMm * 10) / 10);

    const pdf = new jsPDF({
      orientation: pdfW >= pdfH ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [pdfW, pdfH],
    });

    pdf.addImage(dataUrl, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const filename = `${baseFilename}.pdf`;
    return { blobUrl, filename, previewDataUrl: dataUrl, mode };
  } finally {
    if (needsWhiteBg) {
      canvas.backgroundColor = prevBg;
    }
    if (prevVpt) {
      canvas.setViewportTransform(prevVpt);
    }
    canvas.requestRenderAll();
  }
}
