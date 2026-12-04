'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import {
  findUnifiedTemplate,
  renderUnifiedTemplatePreview,
} from '@/features/design-workspace/unifiedTemplates';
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
 * Hydration-safe thumbnail for Dashboard Vault cards.
 * Renders the EXACT saved design identically across all systems:
 * 1) Saved Canvas / Template snapshot (`previewDataUrl`)
 * 2) Live Unified Template card (`activeTemplateId`)
 * 3) Artistic Image QR or styled QR code
 */
export function SavedQrThumbnail({
  payload,
  style,
  size = 96,
}: SavedQrThumbnailProps) {
  const locale = useLocale();
  const isThai = locale === 'th';
  const svgContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderedTemplateUrl, setRenderedTemplateUrl] = useState<string | null>(
    null
  );

  const mergedStyle: QrStyleConfig = {
    ...INITIAL_STYLE_CONFIG,
    ...(style ?? {}),
  };
  const savedPreviewUrl = mergedStyle.previewDataUrl ?? null;
  const activeTemplateId = mergedStyle.activeTemplateId ?? null;
  const isImageQr = Boolean(mergedStyle.imageQrDataUrl);
  const hasSnapshot = Boolean(savedPreviewUrl);

  useEffect(() => {
    if (hasSnapshot) return;
    let cancelled = false;

    async function render() {
      // If saved with a Unified Template ID (but no cached previewDataUrl), render it live
      if (activeTemplateId) {
        const tpl = findUnifiedTemplate(activeTemplateId);
        if (tpl) {
          try {
            const url = await renderUnifiedTemplatePreview(
              tpl,
              payload,
              mergedStyle,
              isThai
            );
            if (!cancelled && url) {
              setRenderedTemplateUrl(url);
              return;
            }
          } catch {
            // Fall through to standard QR render
          }
        }
      }

      if (isImageQr) {
        if (!canvasRef.current) return;
        await renderImageQrToCanvas(
          canvasRef.current,
          payload,
          mergedStyle,
          size * 2
        );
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
  }, [
    payload,
    hasSnapshot,
    activeTemplateId,
    isImageQr,
    isThai,
    size,
    JSON.stringify(style ?? {}),
  ]);

  const previewSrc = savedPreviewUrl || renderedTemplateUrl;

  if (previewSrc) {
    return (
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 p-1 shadow-sm"
        style={{
          width: size + 12,
          height: size + 12,
        }}
      >
        <img
          src={previewSrc}
          alt="Saved QR design"
          className="h-full w-full rounded-lg object-contain"
        />
      </div>
    );
  }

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
