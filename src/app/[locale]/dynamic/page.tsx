import { setRequestLocale } from 'next-intl/server';
import { DynamicQrTeaser } from '@/features/dynamic-qr/DynamicQrTeaser';

interface DynamicPageProps {
  params: Promise<{ locale: string }>;
}

export default async function DynamicPage({ params }: DynamicPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DynamicQrTeaser />;
}
