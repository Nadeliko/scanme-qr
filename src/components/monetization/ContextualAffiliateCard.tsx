'use client';

import { useTranslations } from 'next-intl';
import {
  ExternalLink,
  Wifi,
  Landmark,
  CreditCard,
  MessageCircle,
  Sticker,
  type LucideIcon,
} from 'lucide-react';
import type { QrContentType } from '@/features/qr-generator/types';

interface ContextualAffiliateCardProps {
  qrType: QrContentType;
}

type AffiliateKey = 'wifi' | 'promptpay' | 'vcard' | 'whatsapp' | 'default';

const AFFILIATE_CONFIG: Record<
  AffiliateKey,
  { icon: LucideIcon; href: string; accent: string }
> = {
  wifi: {
    icon: Wifi,
    href: '#affiliate-wifi-stand',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  promptpay: {
    icon: Landmark,
    href: '#affiliate-promptpay-tent',
    accent: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  vcard: {
    icon: CreditCard,
    href: '#affiliate-nfc-vcard',
    accent: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  whatsapp: {
    icon: MessageCircle,
    href: '#affiliate-whatsapp-plaque',
    accent: 'bg-green-50 text-green-700 border-green-200',
  },
  default: {
    icon: Sticker,
    href: '#affiliate-vinyl-stickers',
    accent: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
};

function resolveAffiliateKey(qrType: QrContentType): AffiliateKey {
  if (
    qrType === 'wifi' ||
    qrType === 'promptpay' ||
    qrType === 'vcard' ||
    qrType === 'whatsapp'
  ) {
    return qrType;
  }
  return 'default';
}

export function ContextualAffiliateCard({
  qrType,
}: ContextualAffiliateCardProps) {
  const t = useTranslations('monetization.modal.affiliate');
  const key = resolveAffiliateKey(qrType);
  const { icon: Icon, href, accent } = AFFILIATE_CONFIG[key];

  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accent}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          {t('badge')}
        </span>
        <h3 className="mt-0.5 text-sm font-bold text-zinc-900">
          {t(`${key}.title`)}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600">
          {t(`${key}.description`)}
        </p>

        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 underline decoration-zinc-300 underline-offset-4 transition hover:decoration-zinc-900"
        >
          {t('cta')}
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
