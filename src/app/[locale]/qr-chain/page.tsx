import { setRequestLocale } from 'next-intl/server';
import { QrChainTeaser } from '@/features/qr-chain/QrChainTeaser';

interface QrChainPageProps {
  params: Promise<{ locale: string }>;
}

export default async function QrChainPage({ params }: QrChainPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <QrChainTeaser />;
}
