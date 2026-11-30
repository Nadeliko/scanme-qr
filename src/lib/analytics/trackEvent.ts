'use client';

export interface TrackEventPayload {
  eventType:
    | 'page_view'
    | 'qr_download'
    | 'qr_scan'
    | 'prank_start'
    | 'prank_fail'
    | 'prank_win'
    | 'prank_stage_start'
    | 'prank_stage_win';
  qrType?: string | null;
  format?: string | null;
  isImageQr?: boolean;
  isMember?: boolean;
  locale?: string | null;
  path?: string | null;
}

/**
 * Fire-and-forget anonymous analytics tracker.
 * Never blocks UI and never sends user URLs, Wi-Fi passwords, or personal QR content.
 */
export function trackEvent(payload: TrackEventPayload): void {
  if (typeof window === 'undefined') return;

  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
      return;
    }
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // Analytics must never interrupt user actions
  }
}
