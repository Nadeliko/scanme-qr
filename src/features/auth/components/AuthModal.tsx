'use client';

import { useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { PublicUser } from '../types';

export type AuthMode = 'login' | 'register';

interface AuthModalProps {
  isOpen: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onSuccess: (user: PublicUser) => void;
}

export function AuthModal({
  isOpen,
  mode,
  onModeChange,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  if (!isOpen) return null;

  const isRegister = mode === 'register';

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setOauthLoading(true);

    try {
      // Prefer direct Google OAuth on our own domain (hides *.supabase.co on Google consent screen)
      const checkRes = await fetch('/api/auth/google?check=1', {
        cache: 'no-store',
      });
      if (checkRes.ok) {
        const { enabled } = (await checkRes.json()) as { enabled?: boolean };
        if (enabled) {
          window.location.href = `/api/auth/google?next=/${locale}`;
          return;
        }
      }

      // Fallback to standard Supabase OAuth if GOOGLE_CLIENT_ID/SECRET aren't set yet
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setError(t('errors.supabaseNotConfigured'));
        setOauthLoading(false);
        return;
      }

      const redirectTo = `${window.location.origin}/auth/callback?next=/${locale}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });

      if (oauthError) {
        setError(oauthError.message);
        setOauthLoading(false);
      }
    } catch {
      setError(t('errors.generic'));
      setOauthLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();

      if (supabase) {
        if (isRegister) {
          const { data, error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: name.trim() },
              emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}`,
            },
          });

          if (signUpError) {
            setError(signUpError.message);
            return;
          }

          if (data.session && data.user) {
            onSuccess({
              id: data.user.id,
              name: name.trim() || data.user.email?.split('@')[0] || 'Member',
              email: data.user.email ?? email.trim(),
              createdAt: data.user.created_at,
            });
            return;
          }

          // Email confirmation required in Supabase settings
          setNotice(t('checkEmailConfirm'));
          return;
        }

        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError || !data.user) {
          setError(signInError?.message || t('errors.generic'));
          return;
        }

        const meta = data.user.user_metadata ?? {};
        onSuccess({
          id: data.user.id,
          name:
            (typeof meta.full_name === 'string' && meta.full_name) ||
            data.user.email?.split('@')[0] ||
            'Member',
          email: data.user.email ?? email.trim(),
          avatarUrl:
            typeof meta.avatar_url === 'string' ? meta.avatar_url : null,
          createdAt: data.user.created_at,
        });
        return;
      }

      // Local fallback when Supabase .env.local keys are not yet configured
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { name, email, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        user?: PublicUser;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || t('errors.generic'));
        return;
      }

      setName('');
      setEmail('');
      setPassword('');
      onSuccess(data.user);
    } catch {
      setError(t('errors.generic'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl"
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

        {/* Mode Tabs */}
        <div className="mb-5 grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNotice(null);
              onModeChange('login');
            }}
            className={`rounded-lg py-2 transition ${
              !isRegister
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {t('loginTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNotice(null);
              onModeChange('register');
            }}
            className={`rounded-lg py-2 transition ${
              isRegister
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {t('registerTab')}
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="text-xl font-bold tracking-tight text-zinc-900"
        >
          {isRegister ? t('registerTitle') : t('loginTitle')}
        </h2>
        <p className="mt-1 text-xs text-zinc-500">
          {isRegister ? t('registerSubtitle') : t('loginSubtitle')}
        </p>

        {/* Google OAuth Button (via Supabase Auth) */}
        <div className="mt-5">
          <button
            type="button"
            disabled={oauthLoading || submitting}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-60"
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            <span>{t('continueGoogle')}</span>
          </button>
        </div>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-200" />
          <span className="text-[11px] font-medium text-zinc-400">
            {t('orContinueEmail')}
          </span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold text-zinc-700"
              >
                {t('nameLabel')}
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('namePlaceholder')}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-zinc-700"
            >
              {t('emailLabel')}
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-zinc-700"
            >
              {t('passwordLabel')}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('passwordPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || oauthLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {submitting
                ? t('submitting')
                : isRegister
                  ? t('registerButton')
                  : t('loginButton')}
            </span>
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-zinc-500">
          {isRegister ? t('switchToLogin') : t('switchToRegister')}{' '}
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNotice(null);
              onModeChange(isRegister ? 'login' : 'register');
            }}
            className="font-semibold text-zinc-900 underline underline-offset-4"
          >
            {isRegister ? t('loginTab') : t('registerTab')}
          </button>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}
