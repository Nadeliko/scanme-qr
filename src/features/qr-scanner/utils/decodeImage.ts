'use client';

import {
  BinaryBitmap,
  DecodeHintType,
  GlobalHistogramBinarizer,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library';
import jsQR from 'jsqr';
import {
  readBarcodesFromImageData,
  readBarcodesFromImageFile,
  type ReaderOptions,
} from 'zxing-wasm/reader';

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
let cachedZxingReader: QRCodeReader | null = null;

const ZXING_WASM_OPTIONS_LOCAL: ReaderOptions = {
  formats: ['QRCode'],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  binarizer: 'LocalAverage',
  maxNumberOfSymbols: 1,
};

const ZXING_WASM_OPTIONS_GLOBAL: ReaderOptions = {
  formats: ['QRCode'],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  binarizer: 'GlobalHistogram',
  maxNumberOfSymbols: 1,
};

function getZxingReader(): QRCodeReader {
  if (!cachedZxingReader) {
    cachedZxingReader = new QRCodeReader();
  }
  return cachedZxingReader;
}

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

/**
 * Primary engine: ZXing-C++ compiled to WebAssembly (`zxing-wasm`).
 * Handles Halftone / Artistic Image QR codes, rounded dots, angled shots, and framed posters.
 */
async function decodeImageDataWithZxingWasm(
  imageData: ImageData
): Promise<string | null> {
  try {
    const res1 = await readBarcodesFromImageData(
      imageData,
      ZXING_WASM_OPTIONS_LOCAL
    );
    const text1 = res1.find((r) => r.isValid && r.text)?.text ?? res1[0]?.text;
    if (text1) return text1;

    const res2 = await readBarcodesFromImageData(
      imageData,
      ZXING_WASM_OPTIONS_GLOBAL
    );
    const text2 = res2.find((r) => r.isValid && r.text)?.text ?? res2[0]?.text;
    if (text2) return text2;
  } catch {
    // Fall through to pure-JS fallbacks if WASM fails to load
  }
  return null;
}

function decodeCanvasWithZxingJs(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;

  const { width, height } = canvas;
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const luminances = new Uint8ClampedArray(width * height);

  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 1) {
    luminances[j] = Math.round(
      0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]
    );
  }

  const source = new RGBLuminanceSource(luminances, width, height);
  const reader = getZxingReader();
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.TRY_HARDER, true);

  try {
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    const result = reader.decode(bitmap, hints);
    if (result.getText()) return result.getText();
  } catch {
    // Try next binarizer
  }

  try {
    const bitmap = new BinaryBitmap(new GlobalHistogramBinarizer(source));
    const result = reader.decode(bitmap, hints);
    if (result.getText()) return result.getText();
  } catch {
    // No match
  }

  return null;
}

function createContrastBoostedCanvas(
  sourceCanvas: HTMLCanvasElement,
  contrastFactor = 2.0
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  ctx.drawImage(sourceCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.min(
      255,
      Math.max(0, Math.round((gray - 128) * contrastFactor + 128))
    );
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

export function decodeCanvasWithJsQr(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;

  const fullData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const fullMatch = jsQR(fullData.data, canvas.width, canvas.height, {
    inversionAttempts: 'attemptBoth',
  });
  if (fullMatch?.data) return fullMatch.data;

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

async function decodeCanvasMultiEngine(
  canvas: HTMLCanvasElement,
  allowContrastBoost: boolean
): Promise<string | null> {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // 1. ZXing-C++ WebAssembly (strongest on Halftone / Artistic / Styled QRs)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const wasmValue = await decodeImageDataWithZxingWasm(imageData);
  if (wasmValue) return wasmValue;

  // 2. Hardware-accelerated native BarcodeDetector
  const detector = getNativeBarcodeDetector();
  if (detector) {
    try {
      const results = await detector.detect(canvas);
      const value = results.find((r) => r.rawValue)?.rawValue;
      if (value) return value;
    } catch {
      // Continue
    }
  }

  // 3. Pure-JS fallbacks (ZXing-JS + jsQR)
  const zxingJsValue = decodeCanvasWithZxingJs(canvas);
  if (zxingJsValue) return zxingJsValue;

  const jsQrValue = decodeCanvasWithJsQr(canvas);
  if (jsQrValue) return jsQrValue;

  // 4. Contrast-boosted pass for dense photo/halftone backgrounds
  if (allowContrastBoost) {
    const boosted = createContrastBoostedCanvas(canvas, 2.2);
    const boostedCtx = boosted.getContext('2d', { willReadFrequently: true });
    if (boostedCtx) {
      const boostedData = boostedCtx.getImageData(
        0,
        0,
        boosted.width,
        boosted.height
      );
      const wasmBoosted = await decodeImageDataWithZxingWasm(boostedData);
      if (wasmBoosted) return wasmBoosted;
    }

    const zxingBoosted = decodeCanvasWithZxingJs(boosted);
    if (zxingBoosted) return zxingBoosted;

    const jsQrBoosted = decodeCanvasWithJsQr(boosted);
    if (jsQrBoosted) return jsQrBoosted;
  }

  return null;
}

/**
 * Decodes a live <video> frame using native BarcodeDetector -> ZXing-C++ WASM -> jsQR.
 */
export async function decodeVideoFrame(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement
): Promise<string | null> {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  const detector = getNativeBarcodeDetector();
  if (detector) {
    try {
      const results = await detector.detect(video);
      const value = results.find((r) => r.rawValue)?.rawValue;
      if (value) return value;
    } catch {
      // Fall through
    }
  }

  const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
  scratchCanvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  scratchCanvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, scratchCanvas.width, scratchCanvas.height);

  const imageData = ctx.getImageData(
    0,
    0,
    scratchCanvas.width,
    scratchCanvas.height
  );
  const wasmVal = await decodeImageDataWithZxingWasm(imageData);
  if (wasmVal) return wasmVal;

  return decodeCanvasWithJsQr(scratchCanvas);
}

/**
 * Decodes a QR code from an uploaded, dropped, or clipboard-pasted image Blob/File.
 * Runs ZXing-C++ WASM directly on the raw image first, then multi-scale padded + contrast-boosted passes.
 */
export async function decodeQrFromImageBlob(blob: Blob): Promise<string | null> {
  // Fast Pass 0: Let ZXing-C++ WASM decode the raw uploaded file directly (supports full resolution + auto-downscale)
  try {
    const directRes = await readBarcodesFromImageFile(
      blob,
      ZXING_WASM_OPTIONS_LOCAL
    );
    const directText =
      directRes.find((r) => r.isValid && r.text)?.text ?? directRes[0]?.text;
    if (directText) return directText;
  } catch {
    // Continue to padded canvas passes
  }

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

    // Multi-scale passes with white quiet-zone padding
    const maxDims = [1024, 600, 380];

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

      const decoded = await decodeCanvasMultiEngine(canvas, true);
      if (decoded) return decoded;
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
