import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const GOOGLE_OAUTH_COOKIE = 'scanme_google_oauth';

interface StoredOAuthState {
  state: string;
  rawNonce?: string;
  next: string;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const returnedState = searchParams.get('state');
  const errorParam = searchParams.get('error');

  const cookieRaw = request.cookies.get(GOOGLE_OAUTH_COOKIE)?.value;
  let stored: StoredOAuthState | null = null;
  if (cookieRaw) {
    try {
      stored = JSON.parse(cookieRaw) as StoredOAuthState;
    } catch {
      stored = null;
    }
  }

  const safeNext =
    stored?.next &&
    stored.next.startsWith('/') &&
    !stored.next.startsWith('//')
      ? stored.next
      : `/${routing.defaultLocale}`;

  const failRedirect = (reason: string) => {
    const res = NextResponse.redirect(`${origin}${safeNext}?authError=${reason}`);
    res.cookies.delete(GOOGLE_OAUTH_COOKIE);
    return res;
  };

  if (errorParam || !code || !returnedState || !stored || stored.state !== returnedState) {
    return failRedirect('oauth_state_mismatch');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  if (!clientId || !clientSecret) {
    return failRedirect('google_not_configured');
  }

  try {
    // 1. Exchange authorization code for Google id_token directly with Google
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return failRedirect('google_token_exchange_failed');
    }

    const tokenData = (await tokenRes.json()) as { id_token?: string };
    if (!tokenData.id_token) {
      return failRedirect('missing_id_token');
    }

    // 2. Sign into Supabase Auth with the verified Google id_token (preserves auth.users + RLS!)
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return failRedirect('supabase_not_configured');
    }

    const { error: sbError } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: tokenData.id_token,
      ...(stored.rawNonce ? { nonce: stored.rawNonce } : {}),
    });

    if (sbError) {
      console.error('Supabase signInWithIdToken error:', sbError.message);
      return failRedirect('supabase_id_token_failed');
    }

    const res = NextResponse.redirect(`${origin}${safeNext}`);
    res.cookies.delete(GOOGLE_OAUTH_COOKIE);
    return res;
  } catch {
    return failRedirect('oauth_unexpected_error');
  }
}
