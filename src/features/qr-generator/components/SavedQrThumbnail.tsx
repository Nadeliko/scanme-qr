'use client';

import { useEffect, useRef } from 'react';
import { INITIAL_STYLE_CONFIG } from '../constants';
import type { QrStyleConfig } from '../types';
import { buildQrOptions } from '../utils/qrOptions';
import { renderImageQrToCanvas } from '../utils/renderImageQr';

interface SavedQrThumbnailProps {
  payload: string;
  style?: Partial<QrStyleConfig>;
  size?: number;
}

/**
 * Lightweight, hydration-safe QR thumbnail for Dashboard cards (supports both styled QR and Artistic Image QR).
 */
export function SavedQrThumbnail({
  payload,
  style,
  size = 96,
}: SavedQrThumbnailProps) {
  const svgContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mergedStyle: QrStyleConfig = {
    ...INITIAL_STYLE_CONFIG,
    ...(style ?? {}),
  };
  const isImageQr = Boolean(mergedStyle.imageQrDataUrl);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      if (isImageQr) {
        if (!canvasRef.current) return;
        await renderImageQrToCanvas(canvasRef.current, payload, mergedStyle, size * 2);
        return;
      }

      const { default: QRCodeStylingLib } = await import('qr-code-styling');
      if (cancelled || !svgContainerRef.current) return;

      const instance = new QRCodeStylingLib(
        buildQrOptions(payload, mergedStyle, size, 4)
      );
      svgContainerRef.current.innerHTML = '';
      instance.append(svgContainerRef.current);
    }

    render();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, isImageQr, size, JSON.stringify(style ?? {})]);

  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 shadow-sm"
      style={{
        width: size + 12,
        height: size + 12,
        backgroundColor: mergedStyle.backgroundColor,
      }}
    >
      {isImageQr ? (
        <canvas
          ref={canvasRef}
          style={{ width: size, height: size }}
          className="rounded-lg"
        />
      ) : (
        <div
          ref={svgContainerRef}
          style={{ width: size, height: size }}
          className="flex items-center justify-center"
        />
      )}
    </div>
  );
}
