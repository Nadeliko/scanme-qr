import { setRequestLocale } from 'next-intl/server';
import { AdminDashboard } from '@/features/admin/components/AdminDashboard';

interface AdminPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminPage({ params }: AdminPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AdminDashboard />;
}
