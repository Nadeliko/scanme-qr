import { useTranslations } from 'next-intl';
import { ShieldCheck } from 'lucide-react';

export function Footer() {
  const t = useTranslations('footer');

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>{t('tagline')}</span>
        </div>
        <p className="text-xs text-zinc-500">{t('privacy')}</p>
      </div>
    </footer>
  );
}
