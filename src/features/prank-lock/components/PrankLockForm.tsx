'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Check,
  ChevronDown,
  Dices,
  ExternalLink,
  Gamepad2,
  Globe,
  ListChecks,
  MessageSquareText,
} from 'lucide-react';
import { buildPrankPlayUrl } from '../codec';
import {
  CORE_PRANK_GAMES,
  EXTRA_PRANK_GAMES,
  PRANK_GAME_CATALOG,
  type ConcretePrankGameId,
  type PrankDifficulty,
  type PrankDifficultyFilter,
  type PrankGameMeta,
  type PrankLockInput,
} from '../types';

interface PrankLockFormProps {
  value: PrankLockInput;
  onChange: (next: PrankLockInput) => void;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10';

const DIFFICULTY_BADGE_CLASS: Record<PrankDifficulty, string> = {
  easy: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  hard: 'bg-rose-100 text-rose-800',
};

const DIFFICULTY_BADGE_ACTIVE_CLASS: Record<PrankDifficulty, string> = {
  easy: 'bg-emerald-500/25 text-emerald-200',
  medium: 'bg-amber-500/25 text-amber-200',
  hard: 'bg-rose-500/30 text-rose-200',
};

export function PrankLockForm({ value, onChange }: PrankLockFormProps) {
  const t = useTranslations('prank');
  const locale = useLocale();
  const [showMoreGames, setShowMoreGames] = useState(false);

  const isMultiMode = value.gameId === 'random' || value.gameId === 'custom';

  const poolForDiff =
    value.randomDifficulty === 'all'
      ? PRANK_GAME_CATALOG.length
      : PRANK_GAME_CATALOG.filter((g) => g.difficulty === value.randomDifficulty)
          .length;

  const countOptions = Array.from(
    new Set([1, 2, 3, 4, 6, poolForDiff].filter((n) => n <= poolForDiff))
  ).sort((a, b) => a - b);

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
            count: value.randomCount,
            difficulty: value.randomDifficulty,
            customGames: value.customGames,
          },
          window.location.origin,
          locale
        )
      : '';

  const toggleCustomGame = (id: ConcretePrankGameId) => {
    const exists = value.customGames.includes(id);
    const nextList = exists
      ? value.customGames.filter((x) => x !== id)
      : [...value.customGames, id];
    onChange({
      ...value,
      gameId: 'custom',
      customGames: nextList,
    });
  };

  const renderSingleGameCard = (meta: PrankGameMeta) => {
    const active = value.gameId === meta.id;
    return (
      <button
        key={meta.id}
        type="button"
        onClick={() => onChange({ ...value, gameId: meta.id })}
        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
          active
            ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm'
            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
        }`}
      >
        <div className="flex w-full items-center justify-between gap-1.5">
          <span className="truncate text-xs font-bold">
            {t(`gameNames.${meta.id}`)}
          </span>
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
              active
                ? DIFFICULTY_BADGE_ACTIVE_CLASS[meta.difficulty]
                : DIFFICULTY_BADGE_CLASS[meta.difficulty]
            }`}
          >
            {t(`difficulty.${meta.difficulty}`)}
          </span>
        </div>
        <span
          className={`mt-1 line-clamp-1 text-[10px] ${
            active ? 'text-zinc-300' : 'text-zinc-500'
          }`}
        >
          {t(`gameShortDesc.${meta.id}`)}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
          <Gamepad2 className="h-3 w-3" />
          {t('creator.badge')}
        </span>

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

      {/* 2. Minigame Selector (Core 6 + More Games (+6) + Unified Random/Custom Mode) */}
      <div className="space-y-2.5">
        <span className="block text-sm font-semibold text-zinc-800">
          {t('creator.selectGameLabel')}
        </span>

        {/* Core 6 Games */}
        <div className="grid grid-cols-2 gap-2">
          {CORE_PRANK_GAMES.map(renderSingleGameCard)}
        </div>

        {/* Expandable "More Games (+6)" Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowMoreGames((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-3.5 py-2 text-xs font-bold text-zinc-700 transition hover:border-zinc-900 hover:bg-white hover:text-zinc-900"
          >
            <span>
              {showMoreGames
                ? t('creator.hideMoreGames')
                : t('creator.showMoreGames', { count: EXTRA_PRANK_GAMES.length })}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showMoreGames ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showMoreGames && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {EXTRA_PRANK_GAMES.map(renderSingleGameCard)}
            </div>
          )}
        </div>

        {/* Unified Single Button: Random / Multi-Game Customizer */}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...value,
              gameId: isMultiMode ? value.gameId : 'random',
            })
          }
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
            isMultiMode
              ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm'
              : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-900'
          }`}
        >
          <span className="flex items-center gap-2">
            <Dices className="h-4 w-4 shrink-0" />
            <span>
              <span className="block text-xs font-extrabold">
                {t('creator.multiModeButton')}
              </span>
              <span
                className={`block text-[10px] ${
                  isMultiMode ? 'text-zinc-300' : 'text-zinc-500'
                }`}
              >
                {t('creator.multiModeDesc')}
              </span>
            </span>
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isMultiMode
                ? 'bg-white/20 text-white'
                : 'bg-zinc-100 text-zinc-600'
            }`}
          >
            {value.gameId === 'custom'
              ? t('creator.selectedCount', { count: value.customGames.length })
              : t('creator.randomSummary', { count: value.randomCount })}
          </span>
        </button>

        {/* Inline Config Panel for Random / Pick-Your-Own Multi-Game */}
        {isMultiMode && (
          <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5">
            {/* Switch: Random vs Pick Games */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-200/70 p-1">
              <button
                type="button"
                onClick={() => onChange({ ...value, gameId: 'random' })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                  value.gameId === 'random'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Dices className="h-3.5 w-3.5" />
                {t('creator.modeRandom')}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    gameId: 'custom',
                    customGames:
                      value.customGames.length > 0
                        ? value.customGames
                        : ['blind-timer', 'hold-unlock'],
                  })
                }
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                  value.gameId === 'custom'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                {t('creator.modePickOwn')}
              </button>
            </div>

            {value.gameId === 'random' ? (
              <div className="space-y-3">
                {/* Difficulty Filter */}
                <div>
                  <span className="block text-[11px] font-bold text-zinc-600">
                    {t('creator.difficultyLabel')}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(
                      ['all', 'easy', 'medium', 'hard'] as PrankDifficultyFilter[]
                    ).map((df) => {
                      const active = value.randomDifficulty === df;
                      const maxForDf =
                        df === 'all'
                          ? PRANK_GAME_CATALOG.length
                          : PRANK_GAME_CATALOG.filter((g) => g.difficulty === df)
                              .length;
                      return (
                        <button
                          key={df}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...value,
                              randomDifficulty: df,
                              randomCount: Math.min(value.randomCount, maxForDf),
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                            active
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          {t(`difficulty.${df}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Number of Games */}
                <div>
                  <span className="block text-[11px] font-bold text-zinc-600">
                    {t('creator.countLabel')}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {countOptions.map((num) => {
                      const active = value.randomCount === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() =>
                            onChange({ ...value, randomCount: num })
                          }
                          className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition ${
                            active
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          {num === poolForDiff
                            ? t('creator.allCount', { count: num })
                            : num}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Pick Your Own Games Checklist (all 12 games) */
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-zinc-500">
                  {t('creator.pickOwnHint')}
                </p>
                <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {PRANK_GAME_CATALOG.map((meta) => {
                    const orderIdx = value.customGames.indexOf(meta.id);
                    const picked = orderIdx !== -1;
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        onClick={() => toggleCustomGame(meta.id)}
                        className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[11px] font-bold transition ${
                          picked
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        <span className="truncate">
                          {t(`gameNames.${meta.id}`)}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                              picked
                                ? DIFFICULTY_BADGE_ACTIVE_CLASS[meta.difficulty]
                                : DIFFICULTY_BADGE_CLASS[meta.difficulty]
                            }`}
                          >
                            {t(`difficulty.${meta.difficulty}`)}
                          </span>
                          {picked && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-extrabold text-zinc-900">
                              {orderIdx + 1}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {value.customGames.length === 0 && (
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                    <Check className="h-3 w-3" />
                    {t('creator.pickAtLeastOne')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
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
