import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SupportCenterClient } from '@/features/support/components/SupportCenterClient';

interface SupportPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: SupportPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'support' });
  return {
    title: t('title'),
    description: t('subtitle'),
  };
}

export default async function SupportPage({ params }: SupportPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SupportCenterClient />;
}
