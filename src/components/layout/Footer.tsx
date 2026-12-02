import { useTranslations } from 'next-intl';
import { QReatingLogo } from '@/components/brand/QReatingLogo';
import { Link } from '@/i18n/routing';

export function Footer() {
  const t = useTranslations('footer');

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:px-6 md:flex-row md:text-left">
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-zinc-800 md:justify-start">
            <QReatingLogo className="h-5 w-5 shrink-0" />
            <span>{t('tagline')}</span>
          </div>
          <p className="text-xs text-zinc-500">{t('privacy')}</p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-zinc-600"
        >
          <Link href="/" className="transition hover:text-zinc-900">
            {t('links.generator')}
          </Link>
          <Link href="/scan" className="transition hover:text-zinc-900">
            {t('links.scanner')}
          </Link>
          <Link href="/support" className="font-semibold text-orange-600 transition hover:text-orange-700">
            {t('links.support')}
          </Link>
          <Link href="/about" className="transition hover:text-zinc-900">
            {t('links.about')}
          </Link>
          <Link href="/privacy" className="transition hover:text-zinc-900">
            {t('links.privacy')}
          </Link>
          <Link href="/terms" className="transition hover:text-zinc-900">
            {t('links.terms')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
