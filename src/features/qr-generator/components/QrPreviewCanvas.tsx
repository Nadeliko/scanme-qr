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
  emptyHintMobile?: string;
  onImageContrastReport?: (report: ContrastReport | null) => void;
}

export const QrPreviewCanvas = forwardRef<
  QrPreviewCanvasHandle,
  QrPreviewCanvasProps
>(function QrPreviewCanvas(
  { payload, style, emptyHint, emptyHintMobile, onImageContrastReport },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  const isImageQrMode = Boolean(style.imageQrDataUrl);

  const options = useMemo(
    () => buildQrOptions(payload, style, 240, 8),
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
        if (containerRef.current.childElementCount === 0) {
          qrInstanceRef.current.append(containerRef.current);
        }
      }

      setIsMounted(true);
    }

    initQr();

    return () => {
      cancelled = true;
    };
  }, [options, isImageQrMode, style.frameStyle]);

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
      const report = await renderImageQrToCanvas(canvas, payload, style, 480);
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
  const frameSub = style.frameSubtitle?.trim() || '';
  const radius = style.frameRadius ?? 20;
  const borderWidth = style.frameBorderWidth ?? 4;
  const accent = style.frameAccentColor || '#ffffff';
  const innerRadius = Math.max(6, radius - 6);

  const qrBox = (
    <div
      className="relative flex aspect-square h-[164px] w-[164px] items-center justify-center overflow-hidden p-1.5 sm:h-[220px] sm:w-[220px] sm:p-2 lg:h-[256px] lg:w-[256px]"
      style={{
        backgroundColor: style.backgroundColor,
        borderRadius: `${innerRadius}px`,
        border:
          style.frameStyle === 'none'
            ? '1px solid rgba(228,228,231,0.85)'
            : 'none',
      }}
    >
      {!isMounted && (
        <div className="h-full w-full animate-pulse rounded-xl bg-zinc-100" />
      )}

      {/* Artistic Image/Logo QR Canvas */}
      <canvas
        ref={imageCanvasRef}
        className={`h-full w-full rounded-lg transition-opacity duration-150 ${
          isImageQrMode && isMounted ? 'block opacity-100' : 'hidden'
        }`}
      />

      {/* Standard Styled QR SVG Container */}
      <div
        ref={containerRef}
        className={`h-full w-full items-center justify-center transition-opacity duration-150 [&_canvas]:h-full [&_canvas]:w-full [&_svg]:h-full [&_svg]:w-full ${
          !isImageQrMode && isMounted ? 'flex opacity-100' : 'hidden'
        }`}
      />
    </div>
  );

  const renderFramedQr = () => {
    switch (style.frameStyle) {
      case 'none':
        return <div className="max-w-full shadow-sm" style={{ borderRadius: `${innerRadius}px` }}>{qrBox}</div>;

      case 'top':
        return (
          <div
            className="max-w-full shadow-sm transition-all duration-200"
            style={{
              backgroundColor: style.frameColor,
              padding: '12px',
              borderRadius: `${radius}px`,
            }}
          >
            <div className="pb-2.5 text-center">
              <div
                className="text-sm font-extrabold tracking-wide"
                style={{ color: style.frameTextColor }}
              >
                {frameLabel}
              </div>
              {frameSub && (
                <div
                  className="mt-0.5 text-[11px] font-medium opacity-85"
                  style={{ color: style.frameTextColor }}
                >
                  {frameSub}
                </div>
              )}
            </div>
            {qrBox}
          </div>
        );

      case 'bottom':
        return (
          <div
            className="max-w-full shadow-sm transition-all duration-200"
            style={{
              backgroundColor: style.frameColor,
              padding: '12px',
              borderRadius: `${radius}px`,
            }}
          >
            {qrBox}
            <div className="pt-2.5 text-center">
              <div
                className="text-sm font-extrabold tracking-wide"
                style={{ color: style.frameTextColor }}
              >
                {frameLabel}
              </div>
              {frameSub && (
                <div
                  className="mt-0.5 text-[11px] font-medium opacity-85"
                  style={{ color: style.frameTextColor }}
                >
                  {frameSub}
                </div>
              )}
            </div>
          </div>
        );

      case 'card':
        return (
          <div
            className="max-w-full shadow-sm transition-all duration-200"
            style={{
              backgroundColor: accent,
              border: `${borderWidth}px solid ${style.frameColor}`,
              borderRadius: `${radius}px`,
              padding: '14px',
            }}
          >
            {qrBox}
            <div className="mt-3 text-center">
              <div
                className="text-sm font-extrabold tracking-wide"
                style={{ color: style.frameTextColor }}
              >
                {frameLabel}
              </div>
              {frameSub && (
                <div
                  className="mt-0.5 text-[11px] font-medium opacity-75"
                  style={{ color: style.frameTextColor }}
                >
                  {frameSub}
                </div>
              )}
            </div>
          </div>
        );

      case 'badge-top':
        return (
          <div
            className="max-w-full shadow-sm transition-all duration-200"
            style={{
              backgroundColor: accent,
              border: `${borderWidth}px solid ${style.frameColor}`,
              borderRadius: `${radius}px`,
              padding: '14px',
            }}
          >
            <div className="mb-3 flex justify-center">
              <span
                className="inline-block rounded-full px-4 py-1 text-xs font-extrabold tracking-wider"
                style={{
                  backgroundColor: style.frameColor,
                  color: style.frameTextColor,
                }}
              >
                {frameLabel}
              </span>
            </div>
            {qrBox}
            {frameSub && (
              <div
                className="mt-2.5 text-center text-[11px] font-semibold opacity-80"
                style={{ color: style.frameColor }}
              >
                {frameSub}
              </div>
            )}
          </div>
        );

      case 'polaroid':
        return (
          <div
            className="max-w-full overflow-hidden shadow-md transition-all duration-200"
            style={{
              backgroundColor: accent,
              border: `${Math.max(2, Math.round(borderWidth / 2))}px solid ${style.frameColor}`,
              borderRadius: `${radius}px`,
            }}
          >
            <div
              className="h-2.5 w-full"
              style={{ backgroundColor: style.frameColor }}
            />
            <div className="px-3.5 pt-3.5 pb-4">
              {qrBox}
              <div
                className="mx-auto my-3 h-0.5 w-12 rounded-full opacity-35"
                style={{ backgroundColor: style.frameColor }}
              />
              <div className="text-center">
                <div
                  className="text-sm font-extrabold tracking-wide"
                  style={{ color: style.frameTextColor }}
                >
                  {frameLabel}
                </div>
                {frameSub && (
                  <div
                    className="mt-1 text-[11px] font-medium opacity-75"
                    style={{ color: style.frameTextColor }}
                  >
                    {frameSub}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'phone':
        return (
          <div
            className="max-w-full shadow-md transition-all duration-200"
            style={{
              backgroundColor: style.frameColor,
              borderRadius: `${Math.max(24, radius + 6)}px`,
              padding: '10px 10px 14px',
            }}
          >
            {/* Speaker notch */}
            <div className="mb-2 flex justify-center">
              <div
                className="h-1.5 w-14 rounded-full opacity-35"
                style={{ backgroundColor: style.frameTextColor }}
              />
            </div>
            <div
              className="p-2"
              style={{
                backgroundColor: accent,
                borderRadius: `${Math.max(14, innerRadius)}px`,
              }}
            >
              {qrBox}
            </div>
            <div className="mt-2.5 text-center">
              <div
                className="text-xs font-extrabold tracking-wider"
                style={{ color: style.frameTextColor }}
              >
                {frameLabel}
              </div>
              {frameSub && (
                <div
                  className="mt-0.5 text-[10px] font-medium opacity-80"
                  style={{ color: style.frameTextColor }}
                >
                  {frameSub}
                </div>
              )}
            </div>
          </div>
        );

      case 'ticket':
        return (
          <div
            className="relative max-w-full overflow-hidden shadow-sm transition-all duration-200"
            style={{
              backgroundColor: accent,
              border: `${borderWidth}px solid ${style.frameColor}`,
              borderRadius: `${radius}px`,
              padding: '14px',
            }}
          >
            {/* Ticket side notches */}
            <span
              className="pointer-events-none absolute -left-2.5 bottom-12 h-5 w-5 rounded-full"
              style={{ backgroundColor: style.frameColor }}
            />
            <span
              className="pointer-events-none absolute -right-2.5 bottom-12 h-5 w-5 rounded-full"
              style={{ backgroundColor: style.frameColor }}
            />
            {qrBox}
            <div
              className="my-3 border-t-2 border-dashed opacity-45"
              style={{ borderColor: style.frameColor }}
            />
            <div className="text-center">
              <div
                className="text-sm font-extrabold tracking-wider"
                style={{ color: style.frameTextColor }}
              >
                {frameLabel}
              </div>
              {frameSub && (
                <div
                  className="mt-0.5 text-[11px] font-semibold opacity-75"
                  style={{ color: style.frameTextColor }}
                >
                  {frameSub}
                </div>
              )}
            </div>
          </div>
        );

      case 'double':
        return (
          <div
            className="max-w-full shadow-sm transition-all duration-200"
            style={{
              backgroundColor: accent,
              border: `${borderWidth}px solid ${style.frameColor}`,
              borderRadius: `${radius}px`,
              padding: '5px',
            }}
          >
            <div
              style={{
                border: `1.5px solid ${style.frameColor}`,
                borderRadius: `${Math.max(4, radius - 5)}px`,
                padding: '10px',
              }}
            >
              {qrBox}
              <div className="mt-3 text-center">
                <div
                  className="text-xs font-extrabold tracking-[0.18em]"
                  style={{ color: style.frameTextColor }}
                >
                  {frameLabel}
                </div>
                {frameSub && (
                  <div
                    className="mt-1 text-[11px] font-medium opacity-75"
                    style={{ color: style.frameTextColor }}
                  >
                    {frameSub}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return qrBox;
    }
  };

  return (
    <div className="flex w-full max-w-full flex-col items-center">
      {renderFramedQr()}
      {isUsingFallback && (
        <p className="mt-2 text-center text-xs text-zinc-400 lg:mt-3">
          {emptyHintMobile ? (
            <>
              <span className="lg:hidden">{emptyHintMobile}</span>
              <span className="hidden lg:inline">{emptyHint}</span>
            </>
          ) : (
            emptyHint
          )}
        </p>
      )}
    </div>
  );
});
