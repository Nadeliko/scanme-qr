'use client';

import { useTranslations } from 'next-intl';
import {
  Globe,
  Wifi,
  Contact,
  FileText,
  Mail,
  MessageCircle,
  Landmark,
  Gamepad2,
  type LucideIcon,
} from 'lucide-react';
import type { QrContentType } from '../types';

interface QrTypeTabsProps {
  activeType: QrContentType;
  onSelectType: (type: QrContentType) => void;
  showPromptPay: boolean;
}

const CORE_TABS: Array<{
  id: Exclude<QrContentType, 'promptpay' | 'prank'>;
  icon: LucideIcon;
}> = [
  { id: 'url', icon: Globe },
  { id: 'wifi', icon: Wifi },
  { id: 'vcard', icon: Contact },
  { id: 'text', icon: FileText },
  { id: 'email', icon: Mail },
  { id: 'whatsapp', icon: MessageCircle },
];

export function QrTypeTabs({
  activeType,
  onSelectType,
  showPromptPay,
}: QrTypeTabsProps) {
  const t = useTranslations('studio');

  return (
    <div
      role="tablist"
      aria-label="QR Code Type"
      className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
    >
      {CORE_TABS.map(({ id, icon: Icon }) => {
        const active = activeType === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectType(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'bg-zinc-900 text-white shadow-sm'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{t(`tabs.${id}`)}</span>
          </button>
        );
      })}

      {showPromptPay && (
        <button
          type="button"
          role="tab"
          aria-selected={activeType === 'promptpay'}
          onClick={() => onSelectType('promptpay')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            activeType === 'promptpay'
              ? 'bg-sky-900 text-white shadow-sm'
              : 'border border-sky-200 bg-sky-50/70 text-sky-900 hover:bg-sky-100/80'
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span>{t('tabs.promptpay')}</span>
        </button>
      )}

      <button
        type="button"
        role="tab"
        aria-selected={activeType === 'prank'}
        onClick={() => onSelectType('prank')}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
          activeType === 'prank'
            ? 'bg-zinc-900 text-white shadow-sm ring-2 ring-zinc-900/15'
            : 'border border-zinc-300 bg-zinc-50 text-zinc-800 hover:border-zinc-900 hover:text-zinc-900'
        }`}
      >
        <Gamepad2 className="h-3.5 w-3.5" />
        <span>{t('tabs.prank')}</span>
      </button>
    </div>
  );
}
