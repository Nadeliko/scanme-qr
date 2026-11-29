'use client';

import jsQR from 'jsqr';

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

let cachedDetector: BarcodeDetectorLike | null | undefined;

function getNativeBarcodeDetector(): BarcodeDetectorLike | null {
  if (cachedDetector !== undefined) return cachedDetector;
  if (typeof window === 'undefined') {
    cachedDetector = null;
    return null;
  }

  const Ctor = (
    window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
  ).BarcodeDetector;

  if (!Ctor) {
    cachedDetector = null;
    return null;
  }

  try {
    cachedDetector = new Ctor({ formats: ['qr_code'] });
  } catch {
    cachedDetector = null;
  }
  return cachedDetector;
}

export function decodeCanvasWithJsQr(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;

  // Pass 1: Full canvas
  const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const fullMatch = jsQR(fullData.data, canvas.width, canvas.height, {
    inversionAttempts: 'attemptBoth',
  });
  if (fullMatch?.data) return fullMatch.data;

  // Pass 2: Center square crop (helps when QR is smaller inside a wide webcam frame)
  const cropSize = Math.round(Math.min(canvas.width, canvas.height) * 0.72);
  if (cropSize >= 120) {
    const sx = Math.round((canvas.width - cropSize) / 2);
    const sy = Math.round((canvas.height - cropSize) / 2);
    const cropData = ctx.getImageData(sx, sy, cropSize, cropSize);
    const cropMatch = jsQR(cropData.data, cropSize, cropSize, {
      inversionAttempts: 'attemptBoth',
    });
    if (cropMatch?.data) return cropMatch.data;
  }

  return null;
}

/**
 * Verifies whether a rendered QR <canvas> (such as an Artistic Image QR) is actually scannable
 * using native BarcodeDetector and jsQR.
 */
export async function verifyQrCanvasScannable(
  canvas: HTMLCanvasElement
): Promise<boolean> {
  const detector = getNativeBarcodeDetector();
  if (detector) {
    try {
      const results = await detector.detect(canvas);
      if (results.some((r) => Boolean(r.rawValue))) {
        return true;
      }
    } catch {
      // Fallback to jsQR
    }
  }

  return Boolean(decodeCanvasWithJsQr(canvas));
}

/**
 * Decodes a live <video> frame using native BarcodeDetector first (fast & accurate for styled/angled QRs),
 * falling back to multi-pass jsQR on browsers without BarcodeDetector.
 */
export async function decodeVideoFrame(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement
): Promise<string | null> {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  // 1. Hardware-accelerated native BarcodeDetector (Chrome, Edge, Android)
  const detector = getNativeBarcodeDetector();
  if (detector) {
    try {
      const results = await detector.detect(video);
      const value = results.find((r) => r.rawValue)?.rawValue;
      if (value) return value;
    } catch {
      // Fall through to canvas + jsQR
    }
  }

  // 2. Draw downscaled frame (max 720px) for fast jsQR decoding
  const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
  scratchCanvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  scratchCanvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, scratchCanvas.width, scratchCanvas.height);
  return decodeCanvasWithJsQr(scratchCanvas);
}

/**
 * Decodes a QR code from an uploaded, dropped, or clipboard-pasted image Blob/File.
 * Uses native BarcodeDetector + multi-scale jsQR with white quiet-zone padding.
 */
export async function decodeQrFromImageBlob(blob: Blob): Promise<string | null> {
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return null;

    // Try multiple scales (with white quiet-zone padding so edge-to-edge QR images always decode)
    const maxDims = [1400, 800, 480];
    const detector = getNativeBarcodeDetector();

    for (const maxDim of maxDims) {
      const scale = Math.min(1, maxDim / Math.max(natW, natH));
      const drawW = Math.max(1, Math.round(natW * scale));
      const drawH = Math.max(1, Math.round(natH * scale));
      const pad = Math.round(Math.min(drawW, drawH) * 0.08);

      const canvas = document.createElement('canvas');
      canvas.width = drawW + pad * 2;
      canvas.height = drawH + pad * 2;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, pad, pad, drawW, drawH);

      if (detector) {
        try {
          const results = await detector.detect(canvas);
          const value = results.find((r) => r.rawValue)?.rawValue;
          if (value) return value;
        } catch {
          // Fallback to jsQR below
        }
      }

      const jsQrValue = decodeCanvasWithJsQr(canvas);
      if (jsQrValue) return jsQrValue;
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
