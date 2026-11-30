import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { getSessionUserId } from '@/features/auth/session';
import { findUserById } from '@/features/auth/userStore';

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getPremiumEmails(): string[] {
  const raw = process.env.PREMIUM_EMAILS ?? '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = getAdminEmails();
  return admins.includes(email.trim().toLowerCase());
}

/**
 * Admins automatically receive full Premium privileges.
 */
export function isPremiumEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  if (isAdminEmail(email)) return true;
  const normalized = email.trim().toLowerCase();
  return getPremiumEmails().includes(normalized);
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const { url } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export interface AuthenticatedAdminCheck {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isPremium: boolean;
  email: string | null;
  userId: string | null;
}

export async function verifyAdminRequest(): Promise<AuthenticatedAdminCheck> {
  const supabase = await getSupabaseServerClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return {
        isAuthenticated: false,
        isAdmin: false,
        isPremium: false,
        email: null,
        userId: null,
      };
    }
    const email = user.email ?? null;
    return {
      isAuthenticated: true,
      isAdmin: isAdminEmail(email),
      isPremium: isPremiumEmail(email),
      email,
      userId: user.id,
    };
  }

  // Local fallback
  const userId = await getSessionUserId();
  if (!userId) {
    return {
      isAuthenticated: false,
      isAdmin: false,
      isPremium: false,
      email: null,
      userId: null,
    };
  }
  const user = findUserById(userId);
  if (!user) {
    return {
      isAuthenticated: false,
      isAdmin: false,
      isPremium: false,
      email: null,
      userId: null,
    };
  }
  return {
    isAuthenticated: true,
    isAdmin: isAdminEmail(user.email),
    isPremium: isPremiumEmail(user.email),
    email: user.email,
    userId: user.id,
  };
}
