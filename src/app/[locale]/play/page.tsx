import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { PrankPlayerView } from '@/features/prank-lock/components/PrankPlayerView';

interface PlayPageProps {
  params: Promise<{ locale: string }>;
}

export default async function PlayPage({ params }: PlayPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-zinc-400">
          Loading...
        </div>
      }
    >
      <PrankPlayerView />
    </Suspense>
  );
}
