'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Check,
  Dices,
  ExternalLink,
  Gamepad2,
  Globe,
  Grid2x2Plus,
  Layers,
  ListChecks,
  MessageSquareText,
  Sparkles,
  X,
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
  compact?: boolean;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 sm:text-sm';

const DIFFICULTY_BADGE_CLASS: Record<PrankDifficulty, string> = {
  easy: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  hard: 'bg-rose-100 text-rose-800',
};

const DIFFICULTY_BADGE_ACTIVE_CLASS: Record<PrankDifficulty, string> = {
  easy: 'bg-white/25 text-white',
  medium: 'bg-white/25 text-white',
  hard: 'bg-white/25 text-white',
};

export function PrankLockForm({
  value,
  onChange,
  compact = false,
}: PrankLockFormProps) {
  const t = useTranslations('prank');
  const locale = useLocale();
  const [moreGamesModalOpen, setMoreGamesModalOpen] = useState(false);
  const [multiModalOpen, setMultiModalOpen] = useState(false);

  const isMultiMode = value.gameId === 'random' || value.gameId === 'custom';
  const activeExtraGame = EXTRA_PRANK_GAMES.find((g) => g.id === value.gameId);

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

  const handleOpenMultiModal = () => {
    if (!isMultiMode) {
      onChange({ ...value, gameId: 'random' });
    }
    setMultiModalOpen(true);
  };

  const renderSingleGameCard = (
    meta: PrankGameMeta,
    closeModalOnSelect = false
  ) => {
    const active = value.gameId === meta.id;
    return (
      <button
        key={meta.id}
        type="button"
        onClick={() => {
          onChange({ ...value, gameId: meta.id });
          if (closeModalOnSelect) setMoreGamesModalOpen(false);
        }}
        className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition ${
          active
            ? 'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-500/20'
            : 'border-zinc-200 bg-white text-zinc-800 hover:border-orange-300 hover:bg-orange-50/40'
        }`}
      >
        <div className="flex w-full items-center justify-between gap-1">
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
          className={`mt-0.5 line-clamp-1 text-[10px] ${
            closeModalOnSelect
              ? 'block'
              : compact
                ? 'block'
                : 'hidden sm:block'
          } ${active ? 'text-orange-50' : 'text-zinc-500'}`}
        >
          {t(`gameShortDesc.${meta.id}`)}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* Row 1: Target Destination + Optional Hint */}
      <div
        className={
          compact
            ? 'grid grid-cols-1 gap-3'
            : 'grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-2.5'
        }
      >
        <div className={compact ? '' : 'sm:col-span-7'}>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="prank-target"
              className="inline-flex shrink-0 items-center text-xs font-bold text-zinc-700"
            >
              <span>
                {value.type === 'url'
                  ? t('creator.urlLabel')
                  : t('creator.textLabel')}
              </span>
              <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
            </label>

            {/* Compact URL vs Secret Text toggle */}
            <div className="inline-flex shrink-0 rounded-lg border border-orange-100 bg-orange-50/60 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => onChange({ ...value, type: 'url' })}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                  value.type === 'url'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-zinc-500 hover:text-orange-600'
                }`}
              >
                <Globe className="h-3 w-3" />
                {t('creator.typeUrl')}
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...value, type: 'text' })}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                  value.type === 'text'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-zinc-500 hover:text-orange-600'
                }`}
              >
                <MessageSquareText className="h-3 w-3" />
                {t('creator.typeText')}
              </button>
            </div>
          </div>

          <input
            id="prank-target"
            type={value.type === 'url' ? 'url' : 'text'}
            maxLength={300}
            value={value.target}
            onChange={(e) => onChange({ ...value, target: e.target.value })}
            placeholder={
              value.type === 'url'
                ? t('creator.urlPlaceholder')
                : t('creator.textPlaceholder')
            }
            className={INPUT_CLASS}
          />
          <p className="mt-1 text-[11px] text-zinc-500">
            {value.type === 'url'
              ? t('creator.urlSubHint')
              : t('creator.textSubHint')}
          </p>
        </div>

        <div className={compact ? '' : 'sm:col-span-5'}>
          <div
            className={
              compact
                ? 'flex items-center'
                : 'flex items-center sm:min-h-[28px]'
            }
          >
            <label
              htmlFor="prank-title"
              className="block truncate text-xs font-bold text-zinc-700"
            >
              {t('creator.titleLabel')}
            </label>
          </div>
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
      </div>

      {/* Row 2: Minigame Selector (Core 6 + Prominent "Multi-Game" Popup + "More Games" Popup) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-700">
            {t('creator.selectGameLabel')}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
            <Gamepad2 className="h-3 w-3" />
            {PRANK_GAME_CATALOG.length}
          </span>
        </div>

        {/* Core 6 Games: 2 cols in compact/mobile, 3 cols on wide desktop */}
        <div
          className={
            compact
              ? 'grid grid-cols-2 gap-2'
              : 'grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2'
          }
        >
          {CORE_PRANK_GAMES.map((meta) => renderSingleGameCard(meta, false))}
        </div>

        {/* Action Row: Prominent "เล่นหลายเกม" (Multi-Game) + "เกมอื่นๆ (+6)" — both open clean Popups */}
        <div className={compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2'}>
          {/* Prominent Highlighted Multi-Game Button */}
          <button
            type="button"
            onClick={handleOpenMultiModal}
            className={`relative flex items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-left text-xs font-extrabold transition active:scale-[0.99] ${
              isMultiMode
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/30 ring-2 ring-orange-500/30'
                : 'border-2 border-orange-400 bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 shadow-sm hover:from-orange-500 hover:to-amber-500 hover:text-white'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Layers className="h-4 w-4 shrink-0" />
              <span className="truncate">{t('creator.multiModeButton')}</span>
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                isMultiMode
                  ? 'bg-white/25 text-white'
                  : 'bg-orange-500 text-white'
              }`}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {value.gameId === 'custom'
                ? value.customGames.length
                : value.randomCount}
            </span>
          </button>

          {/* More Games (+6) Popup Trigger */}
          <button
            type="button"
            onClick={() => setMoreGamesModalOpen(true)}
            className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
              activeExtraGame
                ? 'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-500/20'
                : 'border-dashed border-orange-200 bg-orange-50/35 text-zinc-700 hover:border-orange-400 hover:bg-orange-50'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Grid2x2Plus className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {activeExtraGame
                  ? t(`gameNames.${activeExtraGame.id}`)
                  : t('creator.showMoreGames', {
                      count: EXTRA_PRANK_GAMES.length,
                    })}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                activeExtraGame
                  ? 'bg-white/25 text-white'
                  : 'bg-orange-100 text-orange-700'
              }`}
            >
              +{EXTRA_PRANK_GAMES.length}
            </span>
          </button>
        </div>
      </div>

      {/* Row 3: Clean Full-Width Quick Test Play Button */}
      <a
        href={testPlayUrl || `/${locale}/play`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600 sm:text-sm"
      >
        <Gamepad2 className="h-4 w-4" />
        <span>{t('creator.testButton')}</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>

      {/* =================================================================== */}
      {/* POPUP 1: More Games (+6) Modal                                      */}
      {/* =================================================================== */}
      {moreGamesModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/45 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setMoreGamesModalOpen(false)}
        >
          <div
            className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Grid2x2Plus className="h-4 w-4 text-orange-500" />
                <h3 className="text-sm font-extrabold text-zinc-900">
                  {t('creator.moreGamesModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMoreGamesModalOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-orange-100/70 hover:text-orange-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2">
              {EXTRA_PRANK_GAMES.map((meta) => renderSingleGameCard(meta, true))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* POPUP 2: Multi-Game Mode Modal (Randomize or Pick Your Own)         */}
      {/* =================================================================== */}
      {multiModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/45 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setMultiModalOpen(false)}
        >
          <div
            className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-orange-500" />
                <h3 className="text-sm font-extrabold text-zinc-900">
                  {t('creator.multiModeModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMultiModalOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-orange-100/70 hover:text-orange-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {/* Switch: Random vs Pick Games */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-orange-100/70 p-1">
                <button
                  type="button"
                  onClick={() => onChange({ ...value, gameId: 'random' })}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    value.gameId === 'random'
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-zinc-600 hover:text-orange-700'
                  }`}
                >
                  <Dices className="h-4 w-4" />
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
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    value.gameId === 'custom'
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-zinc-600 hover:text-orange-700'
                  }`}
                >
                  <ListChecks className="h-4 w-4" />
                  {t('creator.modePickOwn')}
                </button>
              </div>

              {value.gameId === 'random' ? (
                <div className="space-y-4">
                  {/* Difficulty Filter */}
                  <div>
                    <span className="block text-xs font-bold text-zinc-700">
                      {t('creator.difficultyLabel')}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(
                        [
                          'all',
                          'easy',
                          'medium',
                          'hard',
                        ] as PrankDifficultyFilter[]
                      ).map((df) => {
                        const active = value.randomDifficulty === df;
                        const maxForDf =
                          df === 'all'
                            ? PRANK_GAME_CATALOG.length
                            : PRANK_GAME_CATALOG.filter(
                                (g) => g.difficulty === df
                              ).length;
                        return (
                          <button
                            key={df}
                            type="button"
                            onClick={() =>
                              onChange({
                                ...value,
                                randomDifficulty: df,
                                randomCount: Math.min(
                                  value.randomCount,
                                  maxForDf
                                ),
                              })
                            }
                            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                              active
                                ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-300'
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
                    <span className="block text-xs font-bold text-zinc-700">
                      {t('creator.countLabel')}
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {countOptions.map((num) => {
                        const active = value.randomCount === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() =>
                              onChange({ ...value, randomCount: num })
                            }
                            className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition ${
                              active
                                ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-300'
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
                  <p className="text-xs font-semibold text-zinc-500">
                    {t('creator.pickOwnHint')}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRANK_GAME_CATALOG.map((meta) => {
                      const orderIdx = value.customGames.indexOf(meta.id);
                      const picked = orderIdx !== -1;
                      return (
                        <button
                          key={meta.id}
                          type="button"
                          onClick={() => toggleCustomGame(meta.id)}
                          className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                            picked
                              ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-300'
                          }`}
                        >
                          <span className="truncate">
                            {t(`gameNames.${meta.id}`)}
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            {picked ? (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-orange-600">
                                {orderIdx + 1}
                              </span>
                            ) : (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[9px] ${DIFFICULTY_BADGE_CLASS[meta.difficulty]}`}
                              >
                                {t(`difficulty.${meta.difficulty}`)}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {value.customGames.length === 0 && (
                    <p className="flex items-center gap-1 text-xs font-semibold text-rose-600">
                      <Check className="h-3.5 w-3.5" />
                      {t('creator.pickAtLeastOne')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end border-t border-orange-100 bg-orange-50/30 px-5 py-3">
              <button
                type="button"
                onClick={() => setMultiModalOpen(false)}
                className="rounded-xl bg-orange-500 px-6 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
              >
                {t('creator.doneButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
