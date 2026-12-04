import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Thai } from 'next/font/google';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { SITE_CONFIG } from '@/config/site';
import { routing, type AppLocale } from '@/i18n/routing';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageViewTracker } from '@/components/analytics/PageViewTracker';
import { AuthProvider } from '@/features/auth/AuthContext';
import '../globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ['thai'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-noto-sans-thai',
  display: 'swap',
});

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale: AppLocale = routing.locales.includes(locale as AppLocale)
    ? (locale as AppLocale)
    : routing.defaultLocale;

  const t = await getTranslations({ locale: safeLocale, namespace: 'metadata' });
  const canonicalUrl = `${SITE_CONFIG.url}/${safeLocale}`;

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: {
      default: t('title'),
      template: `%s | ${SITE_CONFIG.name}`,
    },
    description: t('description'),
    applicationName: SITE_CONFIG.name,
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
        { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
        { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      shortcut: ['/favicon.ico'],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    manifest: '/site.webmanifest',
    keywords:
      safeLocale === 'th'
        ? [
            'สร้าง QR Code ฟรี',
            'สร้าง QR Code ไม่มีวันหมดอายุ',
            'สร้าง QR พร้อมเพย์',
            'สแกน QR Code ออนไลน์',
            'QR Code รูปภาพ',
            'QReating',
          ]
        : [
            'free QR code generator',
            'static QR code never expires',
            'QR code scanner online',
            'image QR code generator',
            'logo QR code',
            'QReating',
          ],
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${SITE_CONFIG.url}/en`,
        th: `${SITE_CONFIG.url}/th`,
        'x-default': `${SITE_CONFIG.url}/en`,
      },
    },
    openGraph: {
      type: 'website',
      siteName: SITE_CONFIG.name,
      title: t('title'),
      description: t('description'),
      url: canonicalUrl,
      locale: safeLocale === 'th' ? 'th_TH' : 'en_US',
      images: [
        {
          url: `${SITE_CONFIG.url}/icon-512x512.png`,
          width: 512,
          height: 512,
          alt: SITE_CONFIG.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
    },
    robots: {
      index: true,
      follow: true,
    },
    verification: SITE_CONFIG.googleSiteVerification
      ? { google: SITE_CONFIG.googleSiteVerification }
      : undefined,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as AppLocale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const tMeta = await getTranslations({ locale, namespace: 'metadata' });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_CONFIG.url}/#organization`,
        name: SITE_CONFIG.name,
        url: SITE_CONFIG.url,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_CONFIG.url}/icon-512x512.png`,
          width: 512,
          height: 512,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_CONFIG.url}/#website`,
        name: SITE_CONFIG.name,
        url: SITE_CONFIG.url,
        publisher: {
          '@id': `${SITE_CONFIG.url}/#organization`,
        },
      },
      {
        '@type': 'WebApplication',
        name: SITE_CONFIG.name,
        url: `${SITE_CONFIG.url}/${locale}`,
        image: `${SITE_CONFIG.url}/icon-512x512.png`,
        description: tMeta('description'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
    ],
  };

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${notoSansThai.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        {/* Google AdSense Auto-Loader (activates automatically when NEXT_PUBLIC_ADSENSE_CLIENT_ID is set) */}
        {SITE_CONFIG.adsense.clientId && (
          <Script
            id="google-adsense"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
              SITE_CONFIG.adsense.clientId
            )}`}
            crossOrigin="anonymous"
          />
        )}

        <NextIntlClientProvider messages={messages}>
          <AuthProvider>
            <PageViewTracker />
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
