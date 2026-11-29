'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type QRCodeStyling from 'qr-code-styling';
import type { ContrastReport, QrStyleConfig } from '../types';
import { buildQrOptions } from '../utils/qrOptions';
import { renderImageQrToCanvas } from '../utils/renderImageQr';

export interface QrPreviewCanvasHandle {
  getInstance: () => QRCodeStyling | null;
}

interface QrPreviewCanvasProps {
  payload: string;
  style: QrStyleConfig;
  emptyHint: string;
  onImageContrastReport?: (report: ContrastReport | null) => void;
}

export const QrPreviewCanvas = forwardRef<
  QrPreviewCanvasHandle,
  QrPreviewCanvasProps
>(function QrPreviewCanvas(
  { payload, style, emptyHint, onImageContrastReport },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  const isImageQrMode = Boolean(style.imageQrDataUrl);

  const options = useMemo(
    () => buildQrOptions(payload, style, 248, 8),
    [payload, style]
  );

  useImperativeHandle(
    ref,
    () => ({
      getInstance: () => qrInstanceRef.current,
    }),
    []
  );

  // Standard qr-code-styling renderer
  useEffect(() => {
    if (isImageQrMode) return;
    let cancelled = false;

    async function initQr() {
      const { default: QRCodeStylingLib } = await import('qr-code-styling');
      if (cancelled || !containerRef.current) return;

      if (!qrInstanceRef.current) {
        const instance = new QRCodeStylingLib(options);
        qrInstanceRef.current = instance;
        containerRef.current.innerHTML = '';
        instance.append(containerRef.current);
      } else {
        qrInstanceRef.current.update(options);
      }

      setIsMounted(true);
    }

    initQr();

    return () => {
      cancelled = true;
    };
  }, [options, isImageQrMode]);

  // Artistic Image / Logo-as-QR Canvas renderer + real pixel contrast measurement
  useEffect(() => {
    if (!isImageQrMode) {
      onImageContrastReport?.(null);
      return;
    }
    let cancelled = false;

    async function drawArtisticQr() {
      const canvas = imageCanvasRef.current;
      if (!canvas) return;
      const report = await renderImageQrToCanvas(canvas, payload, style, 496);
      if (!cancelled) {
        setIsMounted(true);
        onImageContrastReport?.(report);
      }
    }

    drawArtisticQr();

    return () => {
      cancelled = true;
    };
  }, [isImageQrMode, payload, style, onImageContrastReport]);

  const isUsingFallback = !payload.trim();
  const frameLabel = (style.frameText.trim() || 'SCAN ME').toUpperCase();

  return (
    <div className="flex flex-col items-center">
      <div
        className="transition-all duration-200"
        style={
          style.frameStyle !== 'none'
            ? {
                backgroundColor: style.frameColor,
                padding: '14px',
                borderRadius: '20px',
              }
            : undefined
        }
      >
        {style.frameStyle === 'top' && (
          <div
            className="pb-2.5 text-center text-sm font-extrabold tracking-wide"
            style={{ color: style.frameTextColor }}
          >
            {frameLabel}
          </div>
        )}

        <div
          className="relative flex h-[264px] w-[264px] items-center justify-center overflow-hidden rounded-2xl border border-zinc-200/80 p-2 shadow-sm"
          style={{ backgroundColor: style.backgroundColor }}
        >
          {!isMounted && (
            <div className="h-[248px] w-[248px] animate-pulse rounded-xl bg-zinc-100" />
          )}

          {/* Artistic Image/Logo QR Canvas */}
          <canvas
            ref={imageCanvasRef}
            className={`h-[248px] w-[248px] rounded-lg transition-opacity duration-150 ${
              isImageQrMode && isMounted ? 'block opacity-100' : 'hidden'
            } ${isUsingFallback ? 'opacity-65' : ''}`}
          />

          {/* Standard Styled QR SVG Container */}
          <div
            ref={containerRef}
            className={`items-center justify-center transition-opacity duration-150 ${
              !isImageQrMode && isMounted ? 'flex opacity-100' : 'hidden'
            } ${isUsingFallback ? 'opacity-65' : ''}`}
          />
        </div>

        {style.frameStyle === 'bottom' && (
          <div
            className="pt-2.5 text-center text-sm font-extrabold tracking-wide"
            style={{ color: style.frameTextColor }}
          >
            {frameLabel}
          </div>
        )}
      </div>

      {isUsingFallback && (
        <p className="mt-3 text-center text-xs text-zinc-400">{emptyHint}</p>
      )}
    </div>
  );
});
