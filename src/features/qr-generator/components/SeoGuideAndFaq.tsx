'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, CheckCircle2, Palette, Download } from 'lucide-react';

const FAQ_KEYS = ['1', '2', '3', '4', '5', '6'] as const;

export function SeoGuideAndFaq() {
  const t = useTranslations('seoGuide');
  const [openIndex, setOpenIndex] = useState<string | null>('1');

  const steps = [
    {
      icon: CheckCircle2,
      title: t('step1Title'),
      desc: t('step1Desc'),
    },
    {
      icon: Palette,
      title: t('step2Title'),
      desc: t('step2Desc'),
    },
    {
      icon: Download,
      title: t('step3Title'),
      desc: t('step3Desc'),
    },
  ];

  return (
    <div className="mt-12 space-y-10">
      {/* 3-Step How-To Guide */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio sm:p-8">
        <span className="inline-flex rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-600">
          {t('howToBadge')}
        </span>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl">
          {t('howToTitle')}
        </h2>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-zinc-100 bg-zinc-50/80 p-5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="mt-3.5 text-sm font-bold text-zinc-900">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-studio sm:p-8">
        <h2 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl">
          {t('faqTitle')}
        </h2>

        <div className="mt-5 divide-y divide-zinc-100">
          {FAQ_KEYS.map((key) => {
            const isOpen = openIndex === key;
            return (
              <div key={key} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-bold text-zinc-900">
                    {t(`faqs.q${key}`)}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {t(`faqs.a${key}`)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
