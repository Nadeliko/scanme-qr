import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { Link } from '@/i18n/routing';

interface PrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PrivacyPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal.privacy' });
  return {
    title: t('title'),
    description: t('intro'),
  };
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  const sections = [
    { title: t('privacy.s1Title'), body: t('privacy.s1Body') },
    { title: t('privacy.s2Title'), body: t('privacy.s2Body') },
    { title: t('privacy.s3Title'), body: t('privacy.s3Body') },
    { title: t('privacy.s4Title'), body: t('privacy.s4Body') },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio sm:p-10">
        <p className="text-xs font-semibold text-zinc-400">
          {t('lastUpdated')}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          {t('privacy.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          {t('privacy.intro')}
        </p>

        <div className="mt-7 space-y-6">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-sm font-bold text-zinc-900">
                {section.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                {section.body}
              </p>
            </section>
          ))}

          <section>
            <h2 className="text-sm font-bold text-zinc-900">
              {t('privacy.s5Title')}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              {t('privacy.s5Body')}{' '}
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="font-semibold text-zinc-900 underline underline-offset-4"
              >
                {SITE_CONFIG.contactEmail}
              </a>
            </p>
          </section>
        </div>

        <div className="mt-8 border-t border-zinc-100 pt-6">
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
