import { setRequestLocale } from 'next-intl/server';
import { QrStudio } from '@/features/qr-generator/components/QrStudio';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <QrStudio />;
}
