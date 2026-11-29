import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';

const GOOGLE_OAUTH_COOKIE = 'scanme_google_oauth';

function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  return {
    clientId,
    clientSecret,
    enabled: Boolean(clientId && clientSecret),
  };
}

/**
 * Initiates direct Google OAuth on our own domain (e.g. scanme-qr.vercel.app)
 * so Google displays our domain instead of *.supabase.co, while still signing into Supabase Auth
 * via `signInWithIdToken` in /api/auth/google/callback.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const { clientId, enabled } = getGoogleOAuthConfig();

  if (searchParams.get('check') === '1') {
    return NextResponse.json({ enabled });
  }

  const nextParam = searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : `/${routing.defaultLocale}`;

  if (!enabled) {
    return NextResponse.redirect(`${origin}${safeNext}?authError=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  const rawNonce = crypto.randomBytes(16).toString('hex');
  const hashedNonce = crypto
    .createHash('sha256')
    .update(rawNonce)
    .digest('hex');
  const redirectUri = `${origin}/api/auth/google/callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', hashedNonce);
  authUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(
    GOOGLE_OAUTH_COOKIE,
    JSON.stringify({ state, rawNonce, next: safeNext }),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 10,
    }
  );

  return response;
}
