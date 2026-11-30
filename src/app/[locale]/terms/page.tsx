import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';

interface TermsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: TermsPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal.terms' });
  return {
    title: t('title'),
    description: t('intro'),
  };
}

export default async function TermsPage({ params }: TermsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  const sections = [
    { title: t('terms.s1Title'), body: t('terms.s1Body') },
    { title: t('terms.s2Title'), body: t('terms.s2Body') },
    { title: t('terms.s3Title'), body: t('terms.s3Body') },
    { title: t('terms.s4Title'), body: t('terms.s4Body') },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio sm:p-10">
        <p className="text-xs font-semibold text-zinc-400">
          {t('lastUpdated')}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          {t('terms.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          {t('terms.intro')}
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
