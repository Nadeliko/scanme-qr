import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft, Mail, QrCode } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { Link } from '@/i18n/routing';

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AboutPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal.about' });
  return {
    title: t('title'),
    description: t('subtitle'),
  };
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio sm:p-10">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-900 text-white">
          <QrCode className="h-5 w-5" />
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          {t('about.title')}
        </h1>
        <p className="mt-2 text-sm font-medium text-zinc-600 sm:text-base">
          {t('about.subtitle')}
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-zinc-700">
          <p>{t('about.p1')}</p>
          <p>{t('about.p2')}</p>
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
          <h2 className="text-sm font-bold text-zinc-900">
            {t('about.contactTitle')}
          </h2>
          <p className="mt-1 text-xs text-zinc-600">{t('about.contactDesc')}</p>
          <a
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>{SITE_CONFIG.contactEmail}</span>
          </a>
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600 transition hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('backHome')}
          </Link>
        </div>
      </div>
    </article>
  );
}
