'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Bookmark,
  ChevronDown,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { QReatingLogo } from '@/components/brand/QReatingLogo';
import { FEATURE_FLAGS } from '@/config/features';
import { useAuth } from '@/features/auth/AuthContext';
import { Link, usePathname, useRouter, type AppLocale } from '@/i18n/routing';

export function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, loading, openAuthModal, logout } = useAuth();
  const [avatarError, setAvatarError] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const lastScrollYRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);
  const pinnedOpenRef = useRef(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  // Auto-collapse Navbar when scrolled down & stopped; expand while scrolling;
  // plus a pull-down pill button to reveal Navbar anytime.
  useEffect(() => {
    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const handleScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;
      lastScrollYRef.current = y;

      if (y <= 40) {
        clearIdleTimer();
        pinnedOpenRef.current = false;
        setNavCollapsed(false);
        return;
      }

      // Scrolling down releases manual pin
      if (delta > 6) {
        pinnedOpenRef.current = false;
      }

      // Expand while actively scrolling so navigation is always accessible
      if (Math.abs(delta) > 4 && !pinnedOpenRef.current) {
        setNavCollapsed(false);
      }

      // Once user stops scrolling while scrolled down, smoothly collapse Navbar
      clearIdleTimer();
      if (!pinnedOpenRef.current) {
        idleTimerRef.current = window.setTimeout(() => {
          if (window.scrollY > 56 && !pinnedOpenRef.current) {
            setNavCollapsed(true);
          }
        }, 900);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearIdleTimer();
    };
  }, []);

  const handleRevealNavbar = () => {
    pinnedOpenRef.current = true;
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    setNavCollapsed(false);
  };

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
    <>
      <header
        className={`sticky top-0 z-40 border-b border-orange-100/90 bg-white/92 backdrop-blur-md transition-transform duration-300 ease-out ${
          navCollapsed ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:h-[70px] sm:gap-4 sm:px-6">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-zinc-900"
          >
            <QReatingLogo className="h-9 w-9 shrink-0" />
            <span className="text-lg font-extrabold tracking-tight sm:text-xl">
              <span className="text-[#FE3501]">QR</span>eating
            </span>
          </Link>
        </div>

        {/* Center: Navigation Items (Dynamic QR & Game hidden via feature flags) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-2xl border border-orange-100 bg-orange-50/50 p-1.5 md:flex"
        >
          <Link
            href="/"
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              isGenerator
                ? 'bg-white text-orange-600 shadow-sm'
                : 'text-zinc-600 hover:text-orange-600'
            }`}
          >
            {t('generator')}
          </Link>

          <Link
            href="/scan"
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              isScanner
                ? 'bg-white text-orange-600 shadow-sm'
                : 'text-zinc-600 hover:text-orange-600'
            }`}
          >
            <ScanLine className="h-4 w-4" />
            {t('scanner')}
          </Link>

          {user && (
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                isDashboard
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-zinc-600 hover:text-orange-600'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {t('dashboard')}
            </Link>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                isAdminPage
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-orange-700 hover:bg-orange-100/70'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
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
                  className="inline-flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50/40 px-3 py-1.5 text-sm font-semibold text-zinc-800 transition hover:bg-orange-50"
                >
                  {user.avatarUrl && !avatarError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-7 w-7 rounded-full object-cover ring-1 ring-orange-200"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white uppercase">
                      {user.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {user.name}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  title={t('logout')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('logout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold text-zinc-700 transition hover:border-orange-200 hover:bg-orange-50/40"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{t('login')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="hidden items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600 sm:inline-flex"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{t('register')}</span>
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Mobile Nav Row — clean segmented pills with thumb-friendly tap targets */}
      <div className="border-t border-orange-100/80 bg-orange-50/40 px-3 py-2 md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/"
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              isGenerator
                ? 'bg-orange-500 text-white shadow-sm'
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
                ? 'bg-orange-500 text-white shadow-sm'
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
                  ? 'bg-orange-500 text-white shadow-sm'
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
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'border border-orange-200 bg-orange-50 text-orange-700'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('admin')}
            </Link>
          )}
        </div>
      </div>
      </header>

      {/* Pull-Down Button when Navbar is collapsed after scrolling down */}
      {navCollapsed && (
        <button
          type="button"
          onClick={handleRevealNavbar}
          aria-label="Show navigation bar"
          className="fixed left-1/2 top-2 z-40 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-orange-200 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-orange-600 shadow-md shadow-orange-950/10 backdrop-blur-md transition hover:bg-orange-50 active:scale-95"
        >
          <QReatingLogo className="h-4 w-4 shrink-0" />
          <span className="font-extrabold text-zinc-900">
            <span className="text-[#FE3501]">QR</span>eating
          </span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      )}
    </>
  );
}
