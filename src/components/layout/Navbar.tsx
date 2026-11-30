'use client';

import { useLocale, useTranslations } from 'next-intl';
import {
  Bookmark,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { FEATURE_FLAGS } from '@/config/features';
import { useAuth } from '@/features/auth/AuthContext';
import { Link, usePathname, useRouter, type AppLocale } from '@/i18n/routing';

export function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, loading, openAuthModal, logout } = useAuth();

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.replace(`${pathname}${search}${hash}`, { locale: nextLocale });
  };

  const isGenerator = pathname === '/';
  const isScanner = pathname === '/scan';
  const isDynamic = pathname === '/dynamic';
  const isQrChain = pathname === '/qr-chain';
  const isDashboard = pathname === '/dashboard';
  const isAdminPage = pathname === '/admin';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-zinc-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <QrCode className="h-4 w-4" />
            </span>
            <span className="text-base font-extrabold">{t('brand')}</span>
          </Link>
        </div>

        {/* Center: Navigation Items (Dynamic QR & Game hidden via feature flags) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-xl border border-zinc-200/80 bg-zinc-50 p-1 md:flex"
        >
          <Link
            href="/"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isGenerator
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {t('generator')}
          </Link>

          <Link
            href="/scan"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isScanner
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            {t('scanner')}
          </Link>

          {user && (
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isDashboard
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {t('dashboard')}
            </Link>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isAdminPage
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('admin')}
            </Link>
          )}

          {FEATURE_FLAGS.SHOW_DYNAMIC_QR && (
            <Link
              href="/dynamic"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isDynamic
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {t('dynamicQr')}
            </Link>
          )}

          {FEATURE_FLAGS.SHOW_QR_CHAIN_GAME && (
            <Link
              href="/qr-chain"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isQrChain
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <span>{t('qrChain')}</span>
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                {t('comingSoon')}
              </span>
            </Link>
          )}
        </nav>

        {/* Right: Language Switcher + Member Auth Controls */}
        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => handleLocaleSwitch('en')}
              className={`rounded-md px-2 py-1 transition ${
                locale === 'en'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLocaleSwitch('th')}
              className={`rounded-md px-2 py-1 transition ${
                locale === 'th'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              ไทย
            </button>
          </div>

          {!loading &&
            (user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100"
                >
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white uppercase">
                      {user.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="hidden max-w-[100px] truncate sm:inline">
                    {user.name}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  title={t('logout')}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('logout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{t('login')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="hidden items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{t('register')}</span>
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Mobile Nav Row — clean segmented pills with thumb-friendly tap targets */}
      <div className="border-t border-zinc-100 bg-zinc-50/80 px-3 py-2 md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/"
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              isGenerator
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'border border-zinc-200 bg-white text-zinc-700'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            {t('generator')}
          </Link>
          <Link
            href="/scan"
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              isScanner
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'border border-zinc-200 bg-white text-zinc-700'
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            {t('scanner')}
          </Link>
          {user && (
            <Link
              href="/dashboard"
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                isDashboard
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'border border-zinc-200 bg-white text-zinc-700'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {t('dashboard')}
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                isAdminPage
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('admin')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
