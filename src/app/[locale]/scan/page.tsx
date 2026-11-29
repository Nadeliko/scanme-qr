import { setRequestLocale } from 'next-intl/server';
import { QrScannerStudio } from '@/features/qr-scanner/components/QrScannerStudio';

interface ScanPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ScanPage({ params }: ScanPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <QrScannerStudio />;
}
