import { NextResponse } from 'next/server';
import { SITE_CONFIG } from '@/config/site';

/**
 * Dynamic /ads.txt endpoint required by Google AdSense.
 * Automatically outputs your publisher line once NEXT_PUBLIC_ADSENSE_CLIENT_ID (ca-pub-...) is set.
 */
export async function GET() {
  const clientId = SITE_CONFIG.adsense.clientId;
  const pubId = clientId.replace(/^ca-/i, '');

  const body = pubId
    ? `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`
    : '# Configure NEXT_PUBLIC_ADSENSE_CLIENT_ID (e.g. ca-pub-1234567890123456) to activate ads.txt\n';

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
