'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Download, Loader2, X } from 'lucide-react';
import type { ExportFormat, QrContentType } from '@/features/qr-generator/types';
import {
  triggerBrowserDownload,
  type ExportResult,
} from '@/features/qr-generator/utils/exportQr';
import { AdSlot } from './AdSlot';
import { ContextualAffiliateCard } from './ContextualAffiliateCard';

interface PostDownloadModalProps {
  isOpen: boolean;
  format: ExportFormat;
  qrType: QrContentType;
  exportResult: ExportResult | null;
  onClose: () => void;
}

const PREPARATION_MS = 1000;

export function PostDownloadModal({
  isOpen,
  format,
  qrType,
  exportResult,
  onClose,
}: PostDownloadModalProps) {
  const t = useTranslations('monetization.modal');
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const hasAutoDownloadedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setProgress(0);
      setIsReady(false);
      hasAutoDownloadedRef.current = false;
      return;
    }

    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, Math.round((elapsed / PREPARATION_MS) * 100));
      setProgress(pct);

      if (elapsed < PREPARATION_MS) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setIsReady(true);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isOpen]);

  // Trigger the download automatically as soon as both the 2s timer and export file are ready.
  useEffect(() => {
    if (isOpen && isReady && exportResult && !hasAutoDownloadedRef.current) {
      hasAutoDownloadedRef.current = true;
      triggerBrowserDownload(exportResult.blobUrl, exportResult.filename);
    }
  }, [isOpen, isReady, exportResult]);

  if (!isOpen) return null;

  const formatUpper = format.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-download-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Status & 2-second Progress Bar */}
        <div className="pr-8">
          <div className="flex items-center gap-2">
            {isReady && exportResult ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
            )}
            <h2
              id="post-download-title"
              className="text-base font-bold text-zinc-900"
            >
              {isReady && exportResult
                ? t('ready')
                : t('preparing', { format: formatUpper })}
            </h2>
          </div>

          {isReady && exportResult ? (
            <p className="mt-1 text-xs text-zinc-500">{t('readyDesc')}</p>
          ) : (
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-right font-mono text-[11px] font-semibold text-zinc-400">
                {progress}%
              </p>
            </div>
          )}
        </div>

        {/* Monetization Zone B: 1 Ad Slot + 1 Contextual Affiliate Card */}
        <div className="mt-5 space-y-3">
          <ContextualAffiliateCard qrType={qrType} />
          <AdSlot zone="zone-b-modal" />
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-end gap-2">
          {isReady && exportResult && (
            <button
              type="button"
              onClick={() =>
                triggerBrowserDownload(
                  exportResult.blobUrl,
                  exportResult.filename
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50"
            >
              <Download className="h-3.5 w-3.5" />
              {t('downloadAgain')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
