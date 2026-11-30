import { DynamicQrDetailView } from '@/features/dynamic-qr/components/DynamicQrDetailView';

export default async function DynamicQrDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DynamicQrDetailView id={id} />;
}
