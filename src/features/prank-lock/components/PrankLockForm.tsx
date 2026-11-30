'use client';

import { useLocale, useTranslations } from 'next-intl';
import {
  Dices,
  ExternalLink,
  Flame,
  Gamepad2,
  Globe,
  MessageSquareText,
} from 'lucide-react';
import { buildPrankPlayUrl } from '../codec';
import type { PrankGameId, PrankLockInput } from '../types';

interface PrankLockFormProps {
  value: PrankLockInput;
  onChange: (next: PrankLockInput) => void;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10';

const GAME_OPTIONS: Array<{
  id: PrankGameId;
  badge?: 'random' | 'hard';
  spanFull?: boolean;
}> = [
  { id: 'blind-timer' },
  { id: 'hold-unlock' },
  { id: 'slippery-slider' },
  { id: 'dodging-boss' },
  { id: 'troll-captcha' },
  { id: 'shaky-maze' },
  { id: 'random', badge: 'random' },
  { id: 'gauntlet', badge: 'hard' },
  { id: 'all-games', badge: 'hard', spanFull: true },
];

export function PrankLockForm({ value, onChange }: PrankLockFormProps) {
  const t = useTranslations('prank');
  const locale = useLocale();

  const effectiveTarget = value.target.trim() || t('creator.demoTarget');
  const effectiveType = value.target.trim() ? value.type : 'text';

  const testPlayUrl =
    typeof window !== 'undefined'
      ? buildPrankPlayUrl(
          {
            target: effectiveTarget,
            type: effectiveType,
            gameId: value.gameId,
            title: value.title,
          },
          window.location.origin,
          locale
        )
      : '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
            <Gamepad2 className="h-3 w-3" />
            {t('creator.badge')}
          </span>
        </div>

        {/* URL vs Secret Text toggle */}
        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onChange({ ...value, type: 'url' })}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
              value.type === 'url'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Globe className="h-3 w-3" />
            {t('creator.typeUrl')}
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, type: 'text' })}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
              value.type === 'text'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <MessageSquareText className="h-3 w-3" />
            {t('creator.typeText')}
          </button>
        </div>
      </div>

      {/* 1. Target Destination */}
      <div>
        <label
          htmlFor="prank-target"
          className="block text-sm font-semibold text-zinc-800"
        >
          {value.type === 'url'
            ? t('creator.urlLabel')
            : t('creator.textLabel')}
        </label>
        {value.type === 'url' ? (
          <input
            id="prank-target"
            type="url"
            value={value.target}
            onChange={(e) => onChange({ ...value, target: e.target.value })}
            placeholder={t('creator.urlPlaceholder')}
            className={INPUT_CLASS}
          />
        ) : (
          <textarea
            id="prank-target"
            rows={2}
            maxLength={300}
            value={value.target}
            onChange={(e) => onChange({ ...value, target: e.target.value })}
            placeholder={t('creator.textPlaceholder')}
            className={INPUT_CLASS}
          />
        )}
      </div>

      {/* 2. Minigame Selector (6 games + Random + 3-Stage Gauntlet) */}
      <div>
        <span className="block text-sm font-semibold text-zinc-800">
          {t('creator.selectGameLabel')}
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {GAME_OPTIONS.map(({ id, badge, spanFull }) => {
            const active = value.gameId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ ...value, gameId: id })}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                  spanFull ? 'col-span-2' : ''
                } ${
                  active
                    ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm'
                    : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-1 text-xs font-bold">
                  <span className="truncate">{t(`gameNames.${id}`)}</span>
                  {badge === 'random' && (
                    <Dices
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-zinc-300' : 'text-zinc-400'
                      }`}
                    />
                  )}
                  {badge === 'hard' && (
                    <Flame
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-amber-300' : 'text-zinc-700'
                      }`}
                    />
                  )}
                </span>
                <span
                  className={`mt-0.5 line-clamp-1 text-[10px] ${
                    active ? 'text-zinc-300' : 'text-zinc-500'
                  }`}
                >
                  {t(`gameShortDesc.${id}`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Optional Custom Title / Hint */}
      <div>
        <label
          htmlFor="prank-title"
          className="block text-sm font-semibold text-zinc-800"
        >
          {t('creator.titleLabel')}
        </label>
        <input
          id="prank-title"
          type="text"
          maxLength={60}
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
          placeholder={t('creator.titlePlaceholder')}
          className={INPUT_CLASS}
        />
      </div>

      {/* Always-visible Quick Test Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
        <span className="text-xs font-medium text-zinc-600">
          {t('creator.readyHint')}
        </span>
        <a
          href={testPlayUrl || `/${locale}/play`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800"
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          <span>{t('creator.testButton')}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
