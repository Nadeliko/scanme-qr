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
    <div className="space-y-2" role="tablist" aria-label="QR Code Type">
      {/* Row 1: Standard Utility QR Modes */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar lg:gap-2 lg:pb-1">
        {CORE_TABS.map(({ id, icon: Icon }) => {
          const active = activeType === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectType(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition lg:gap-2 lg:px-4 lg:py-2.5 lg:text-sm ${
                active
                  ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:border-orange-200 hover:bg-orange-50/40 hover:text-orange-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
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
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition lg:gap-2 lg:px-4 lg:py-2.5 lg:text-sm ${
              activeType === 'promptpay'
                ? 'bg-sky-900 text-white shadow-sm'
                : 'border border-sky-200 bg-sky-50/70 text-sky-900 hover:bg-sky-100/80'
            }`}
          >
            <Landmark className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
            <span>{t('tabs.promptpay')}</span>
          </button>
        )}
      </div>

      {/* Row 2: Dedicated Prank Minigame Lock Row */}
      <div className="flex items-center gap-2 border-t border-orange-100/80 pt-1.5 lg:pt-2.5">
        <button
          type="button"
          role="tab"
          aria-selected={activeType === 'prank'}
          onClick={() => onSelectType('prank')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition lg:gap-2 lg:px-4 lg:py-2.5 lg:text-sm ${
            activeType === 'prank'
              ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20 ring-2 ring-orange-500/20'
              : 'border border-orange-200 bg-orange-50/60 text-orange-800 hover:border-orange-400 hover:bg-orange-50 hover:text-orange-900'
          }`}
        >
          <Gamepad2 className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
          <span>{t('tabs.prank')}</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold lg:px-2 lg:text-xs ${
              activeType === 'prank'
                ? 'bg-white/20 text-white'
                : 'bg-orange-200/80 text-orange-900'
            }`}
          >
            12
          </span>
        </button>
      </div>
    </div>
  );
}
