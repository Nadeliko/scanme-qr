import { setRequestLocale } from 'next-intl/server';
import { MemberDashboard } from '@/features/auth/components/MemberDashboard';

interface DashboardPageProps {
  params: Promise<{ locale: string }>;
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <MemberDashboard />;
}
