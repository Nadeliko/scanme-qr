'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  Lock,
  Sparkles,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics/trackEvent';
import { decodePrankPayload } from '../codec';
import { BlindTimerGame } from '../games/BlindTimerGame';
import { BombDefuseGame } from '../games/BombDefuseGame';
import { ColorLiarGame } from '../games/ColorLiarGame';
import { DodgingBossGame } from '../games/DodgingBossGame';
import { FakeLoadingGame } from '../games/FakeLoadingGame';
import { HoldToUnlockGame } from '../games/HoldToUnlockGame';
import { InvisibleTargetGame } from '../games/InvisibleTargetGame';
import { ReverseMathGame } from '../games/ReverseMathGame';
import { ShakyMazeGame } from '../games/ShakyMazeGame';
import { SimonTrollGame } from '../games/SimonTrollGame';
import { SlipperySliderGame } from '../games/SlipperySliderGame';
import { TrollCaptchaGame } from '../games/TrollCaptchaGame';
import { soundEngine } from '../soundEngine';
import {
  CONCRETE_PRANK_GAMES,
  PRANK_GAME_CATALOG,
  type ConcretePrankGameId,
  type PrankPayload,
} from '../types';

function pickGameQueue(payload: PrankPayload): ConcretePrankGameId[] {
  if (payload.gameId === 'custom' && payload.customGames?.length) {
    return [...payload.customGames];
  }
  if (payload.gameId === 'random') {
    const diff = payload.difficulty ?? 'all';
    const pool =
      diff === 'all'
        ? [...CONCRETE_PRANK_GAMES]
        : PRANK_GAME_CATALOG.filter((g) => g.difficulty === diff).map((g) => g.id);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const count = Math.min(shuffled.length, Math.max(1, payload.count ?? 1));
    return shuffled.slice(0, count);
  }
  if (payload.gameId === 'gauntlet') {
    const shuffled = [...CONCRETE_PRANK_GAMES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }
  if (payload.gameId === 'all-games') {
    return [...CONCRETE_PRANK_GAMES];
  }
  if (payload.gameId === 'custom') {
    return ['blind-timer'];
  }
  return [payload.gameId];
}

export function PrankPlayerView() {
  const t = useTranslations('prank');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const encoded = searchParams.get('d') ?? '';
  const startTrackedRef = useRef<string | null>(null);
  const stageTrackedRef = useRef<string | null>(null);

  const payload = useMemo(() => decodePrankPayload(encoded), [encoded]);

  const [queue, setQueue] = useState<ConcretePrankGameId[]>(() =>
    payload ? pickGameQueue(payload) : []
  );
  const [stageIndex, setStageIndex] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const [startTime] = useState<number>(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Re-initialize queue if encoded payload changes + track prank_start once per payload
  useEffect(() => {
    if (!payload) return;
    setQueue(pickGameQueue(payload));
    setStageIndex(0);
    setFailCount(0);
    setFailReason(null);
    setUnlocked(false);

    if (startTrackedRef.current !== encoded) {
      startTrackedRef.current = encoded;
      trackEvent({
        eventType: 'prank_start',
        qrType: payload.gameId,
        format: payload.type,
        locale,
        path: '/play',
      });
    }
  }, [payload, encoded, locale]);

  // Track individual stage starts when in multi-stage (all-games / gauntlet) or random mode
  useEffect(() => {
    if (!payload || unlocked) return;
    const activeStageGame = queue[stageIndex];
    if (!activeStageGame || activeStageGame === payload.gameId) return;

    const stageKey = `${encoded}:${stageIndex}:${activeStageGame}`;
    if (stageTrackedRef.current === stageKey) return;
    stageTrackedRef.current = stageKey;

    trackEvent({
      eventType: 'prank_stage_start',
      qrType: activeStageGame,
      format: `${stageIndex + 1}/${queue.length}`,
      locale,
      path: '/play',
    });
  }, [payload, unlocked, queue, stageIndex, encoded, locale]);

  // Global session timer while playing
  useEffect(() => {
    if (!payload || unlocked) return;
    const id = window.setInterval(() => {
      setElapsedSec((Date.now() - startTime) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [payload, unlocked, startTime]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleStageFail = useCallback(
    (reason?: string) => {
      setFailCount((prev) => prev + 1);
      setFailReason(reason ?? null);
      const activeGame = queue[stageIndex] ?? payload?.gameId ?? 'blind-timer';
      trackEvent({
        eventType: 'prank_fail',
        qrType: activeGame,
        format: payload?.type ?? 'url',
        locale,
        path: '/play',
      });
    },
    [queue, stageIndex, payload, locale]
  );

  const handleStageWin = useCallback(() => {
    setFailReason(null);
    const clearedGame = queue[stageIndex];
    if (clearedGame && payload && clearedGame !== payload.gameId) {
      trackEvent({
        eventType: 'prank_stage_win',
        qrType: clearedGame,
        format: `${stageIndex + 1}/${queue.length}`,
        locale,
        path: '/play',
      });
    }

    if (stageIndex + 1 < queue.length) {
      setStageIndex((prev) => prev + 1);
      return;
    }
    const finalSec = (Date.now() - startTime) / 1000;
    setElapsedSec(finalSec);
    setUnlocked(true);
    soundEngine.playVictoryFanfare();
    trackEvent({
      eventType: 'prank_win',
      qrType: payload?.gameId ?? 'blind-timer',
      format: `${finalSec.toFixed(1)}s`,
      locale,
      path: '/play',
    });
  }, [stageIndex, queue, startTime, payload, locale]);

  const getEscalatingTaunt = (fails: number): string => {
    if (fails <= 0) return '';
    if (fails <= 2) return t('taunts.tier1');
    if (fails <= 5) return t('taunts.tier2');
    return t('taunts.tier3');
  };

  if (!payload) {
    return (
      <section className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-studio">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-zinc-900">
            {t('invalidTitle')}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">{t('invalidDesc')}</p>
          <Link
            href="/?tab=prank"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            <Sparkles className="h-4 w-4" />
            {t('createOwnCta')}
          </Link>
        </div>
      </section>
    );
  }

  const currentGameId = queue[stageIndex] ?? 'blind-timer';
  const gameTitle = t(`gameNames.${payload.gameId}`);
  const currentStageName = t(`gameNames.${currentGameId}`);
  const tauntText = getEscalatingTaunt(failCount);

  const handleCopySecret = async () => {
    await navigator.clipboard.writeText(payload.target);
    setCopiedSecret(true);
    window.setTimeout(() => setCopiedSecret(false), 1800);
  };

  const renderMinigame = (gameId: ConcretePrankGameId) => {
    const key = `${stageIndex}-${gameId}`;
    switch (gameId) {
      case 'blind-timer':
        return (
          <BlindTimerGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'hold-unlock':
        return (
          <HoldToUnlockGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'slippery-slider':
        return (
          <SlipperySliderGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'dodging-boss':
        return (
          <DodgingBossGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'troll-captcha':
        return (
          <TrollCaptchaGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'shaky-maze':
        return (
          <ShakyMazeGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'fake-loading':
        return (
          <FakeLoadingGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'color-liar':
        return (
          <ColorLiarGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'reverse-math':
        return (
          <ReverseMathGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'bomb-defuse':
        return (
          <BombDefuseGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'invisible-target':
        return (
          <InvisibleTargetGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'simon-troll':
        return (
          <SimonTrollGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
    }
  };

  return (
    <section className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio sm:p-7">
        {/* Top Bar: Badge + Stage + Mute Toggle */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-bold text-zinc-700">
            {unlocked ? (
              <Unlock className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-zinc-900" />
            )}
            <span>
              {unlocked
                ? t('unlockedBadge')
                : queue.length > 1
                  ? t('stageBadge', {
                      current: stageIndex + 1,
                      total: queue.length,
                    })
                  : t('lockedBadge')}
            </span>
          </span>

          <div className="flex items-center gap-2">
            {!unlocked && (
              <span className="font-mono text-xs font-semibold text-zinc-400 tabular-nums">
                {elapsedSec.toFixed(1)}s
              </span>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? t('unmute') : t('mute')}
              className="rounded-xl border border-zinc-200 p-2 text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Custom Creator Title / Hint */}
        {payload.title && (
          <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {t('creatorHintLabel')}
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-zinc-900">
              “{payload.title}”
            </p>
          </div>
        )}

        {!unlocked ? (
          /* ACTIVE MINIGAME ARENA */
          <div className="mt-5">
            <h1 className="text-center text-lg font-extrabold tracking-tight text-zinc-900">
              {currentStageName}
            </h1>

            {/* Escalating Fail Taunt Banner */}
            {failCount > 0 && (
              <div className="mt-3 rounded-xl border border-zinc-900/15 bg-zinc-100 px-3.5 py-2 text-center">
                <p className="text-xs font-bold text-zinc-900">
                  {tauntText}{' '}
                  <span className="font-mono text-zinc-500">
                    ({t('failsInline', { count: failCount })})
                  </span>
                </p>
                {failReason && (
                  <p className="mt-0.5 text-[11px] font-medium text-zinc-600">
                    {failReason}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5">{renderMinigame(currentGameId)}</div>
          </div>
        ) : (
          /* VICTORY & SHAREABLE STAT CARD */
          <div className="mt-5 space-y-5">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-sm">
                <Trophy className="h-7 w-7" />
              </div>
              <h1 className="mt-3 text-xl font-extrabold tracking-tight text-zinc-900">
                {t('victoryTitle')}
              </h1>
              <p className="mt-1 text-xs text-zinc-500">
                {t('victorySubtitle')}
              </p>
            </div>

            {/* Shareable Screenshot-Ready Stat Card */}
            <div className="rounded-2xl border-2 border-zinc-900 bg-zinc-50 p-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
                <span className="text-xs font-extrabold text-zinc-900">
                  {gameTitle}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  ScanMe-QR
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {t('statTime')}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-zinc-900">
                    {elapsedSec.toFixed(1)}s
                  </p>
                </div>

                <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {t('statFails')}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-zinc-900">
                    {failCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Primary Unlocked Destination */}
            {payload.type === 'url' ? (
              <div className="space-y-2">
                <a
                  href={payload.target}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-zinc-800"
                >
                  <span>{t('openLinkButton')}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="truncate text-center font-mono text-[11px] text-zinc-400">
                  {payload.target}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {t('secretMessageLabel')}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900"
                  >
                    {copiedSecret ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">{t('copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t('copy')}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-base font-bold text-zinc-900">
                  {payload.target}
                </p>
              </div>
            )}

            {/* Viral UGC Loop CTA */}
            <div className="border-t border-zinc-100 pt-4">
              <Link
                href="/?tab=prank"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-zinc-900 bg-white px-4 py-3 text-center text-xs font-extrabold text-zinc-900 transition hover:bg-zinc-900 hover:text-white"
              >
                <Flame className="h-4 w-4 shrink-0" />
                <span>{t('viralCta')}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
