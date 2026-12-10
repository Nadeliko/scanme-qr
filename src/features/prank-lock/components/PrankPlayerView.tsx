'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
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
import { QReatingLogo } from '@/components/brand/QReatingLogo';
import { AdSlot } from '@/components/monetization/AdSlot';
import { Link, usePathname, useRouter, type AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics/trackEvent';
import { decodePrankPayload } from '../codec';
import { BlindTimerGame } from '../games/BlindTimerGame';
import { FakeLoadingGame } from '../games/FakeLoadingGame';
import { HoldToUnlockGame } from '../games/HoldToUnlockGame';
import { soundEngine } from '../soundEngine';
import {
  CONCRETE_PRANK_GAMES,
  PRANK_GAME_CATALOG,
  type ConcretePrankGameId,
  type PrankPayload,
} from '../types';

const BombDefuse3DGame = dynamic(
  () =>
    import('../games-3d/BombDefuse3DGame').then((m) => m.BombDefuse3DGame),
  { ssr: false }
);
const DodgingBoss3DGame = dynamic(
  () =>
    import('../games-3d/DodgingBoss3DGame').then((m) => m.DodgingBoss3DGame),
  { ssr: false }
);
const ShakyMaze3DGame = dynamic(
  () =>
    import('../games-3d/ShakyMaze3DGame').then((m) => m.ShakyMaze3DGame),
  { ssr: false }
);
const SlipperySlider3DGame = dynamic(
  () =>
    import('../games-3d/SlipperySlider3DGame').then(
      (m) => m.SlipperySlider3DGame
    ),
  { ssr: false }
);
const SimonTroll3DGame = dynamic(
  () =>
    import('../games-3d/SimonTroll3DGame').then((m) => m.SimonTroll3DGame),
  { ssr: false }
);
const InvisibleTarget3DGame = dynamic(
  () =>
    import('../games-3d/InvisibleTarget3DGame').then(
      (m) => m.InvisibleTarget3DGame
    ),
  { ssr: false }
);
const TrollCaptcha3DGame = dynamic(
  () =>
    import('../games-3d/TrollCaptcha3DGame').then(
      (m) => m.TrollCaptcha3DGame
    ),
  { ssr: false }
);
const ColorLiar3DGame = dynamic(
  () =>
    import('../games-3d/ColorLiar3DGame').then((m) => m.ColorLiar3DGame),
  { ssr: false }
);
const ReverseMath3DGame = dynamic(
  () =>
    import('../games-3d/ReverseMath3DGame').then((m) => m.ReverseMath3DGame),
  { ssr: false }
);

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
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const encoded = searchParams.get('d') ?? '';
  const startTrackedRef = useRef<string | null>(null);
  const stageTrackedRef = useRef<string | null>(null);

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.replace(`${pathname}${search}${hash}`, { locale: nextLocale });
  };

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
      <div className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#fffcfa]">
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-studio">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-zinc-900">
              {t('invalidTitle')}
            </h1>
            <p className="mt-2 text-base text-zinc-500">{t('invalidDesc')}</p>
            <Link
              href="/?tab=prank"
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-base font-bold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
            >
              <Sparkles className="h-5 w-5" />
              {t('createOwnCta')}
            </Link>
          </div>
        </div>
        <div className="shrink-0 border-t border-orange-100/80 bg-white/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <AdSlot zone="zone-d-play" />
        </div>
      </div>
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
          <SlipperySlider3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'dodging-boss':
        return (
          <DodgingBoss3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'troll-captcha':
        return (
          <TrollCaptcha3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'shaky-maze':
        return (
          <ShakyMaze3DGame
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
          <ColorLiar3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'reverse-math':
        return (
          <ReverseMath3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'bomb-defuse':
        return (
          <BombDefuse3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'invisible-target':
        return (
          <InvisibleTarget3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
      case 'simon-troll':
        return (
          <SimonTroll3DGame
            key={key}
            onWin={handleStageWin}
            onFail={handleStageFail}
          />
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#fffcfa]">
      {/* Minimal Single-Row Top Bar (leaves maximum vertical space for the minigame) */}
      <header className="shrink-0 border-b border-orange-100/80 bg-white/90 px-3.5 py-2.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center transition hover:scale-105"
              aria-label="QReating"
            >
              <QReatingLogo className="h-8 w-8 shrink-0" />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
              {unlocked ? (
                <Unlock className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-orange-500" />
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
          </div>

          <div className="flex items-center gap-1.5">

            {!unlocked && (
              <span className="rounded-lg bg-zinc-100 px-2 py-1 font-mono text-xs font-bold text-zinc-600 tabular-nums">
                {elapsedSec.toFixed(1)}s
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                handleLocaleSwitch(locale === 'th' ? 'en' : 'th')
              }
              className="rounded-xl border border-orange-100 bg-orange-50/50 px-2.5 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
            >
              {locale === 'th' ? 'EN' : 'ไทย'}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? t('unmute') : t('mute')}
              className="rounded-xl border border-zinc-200 bg-white p-1.5 text-zinc-600 transition hover:border-orange-200 hover:text-orange-600"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Center Single-Screen Game Stage (zero scrolling on mobile!) */}
      <main className="flex min-h-0 flex-1 items-center justify-center px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl border border-orange-100 bg-white p-5 shadow-studio no-scrollbar sm:p-7">
          {/* Custom Creator Title / Hint (compact) */}
          {payload.title && (
            <div className="mb-3 rounded-2xl border border-orange-100 bg-orange-50/50 px-3.5 py-2 text-center">
              <p className="truncate text-sm font-extrabold text-zinc-900">
                “{payload.title}”
              </p>
            </div>
          )}

          {!unlocked ? (
            /* ACTIVE MINIGAME ARENA */
            <div>
              <h1 className="text-center text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl">
                {currentStageName}
              </h1>

              {/* Compact Escalating Fail Taunt Banner */}
              {failCount > 0 && (
                <div className="mt-2.5 rounded-2xl border border-orange-200/80 bg-orange-50 px-3.5 py-2 text-center">
                  <p className="text-xs font-bold text-orange-900 sm:text-sm">
                    {tauntText}{' '}
                    <span className="font-mono text-orange-600">
                      ({t('failsInline', { count: failCount })})
                    </span>
                  </p>
                  {failReason && (
                    <p className="mt-0.5 text-xs font-medium text-zinc-600">
                      {failReason}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-4">{renderMinigame(currentGameId)}</div>
            </div>
          ) : (
            /* VICTORY & SHAREABLE STAT CARD */
            <div className="space-y-4">
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm shadow-orange-500/25">
                  <Trophy className="h-7 w-7" />
                </div>
                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900">
                  {t('victoryTitle')}
                </h1>
                <p className="mt-1 text-sm text-zinc-500">
                  {t('victorySubtitle')}
                </p>
              </div>

              {/* Shareable Screenshot-Ready Stat Card */}
              <div className="rounded-2xl border-2 border-orange-500 bg-orange-50/40 p-4">
                <div className="flex items-center justify-between border-b border-orange-200/70 pb-2">
                  <span className="text-sm font-extrabold text-zinc-900">
                    {gameTitle}
                  </span>
                  <span className="text-xs font-bold tracking-wide text-orange-600">
                    QReating
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('statTime')}
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-extrabold text-zinc-900">
                      {elapsedSec.toFixed(1)}s
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('statFails')}
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-extrabold text-zinc-900">
                      {failCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* Primary Unlocked Destination */}
              {payload.type === 'url' ? (
                <div className="space-y-1.5">
                  <a
                    href={payload.target}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3.5 text-base font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600"
                  >
                    <span>{t('openLinkButton')}</span>
                    <ExternalLink className="h-5 w-5" />
                  </a>
                  <p className="truncate text-center font-mono text-xs text-zinc-400">
                    {payload.target}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-orange-100 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      {t('secretMessageLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySecret}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                    >
                      {copiedSecret ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-600" />
                          <span className="text-emerald-700">{t('copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>{t('copy')}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-lg font-bold text-zinc-900">
                    {payload.target}
                  </p>
                </div>
              )}

              {/* Viral UGC Loop CTA */}
              <div className="border-t border-orange-100 pt-3">
                <Link
                  href="/?tab=prank"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-orange-500 bg-white px-4 py-3 text-center text-sm font-extrabold text-orange-600 transition hover:bg-orange-500 hover:text-white"
                >
                  <Flame className="h-4 w-4 shrink-0" />
                  <span>{t('viralCta')}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Reserved Google AdSense Slot (compact 54px, cleanly separated from game controls) */}
      <footer className="shrink-0 border-t border-orange-100/80 bg-white/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <AdSlot zone="zone-d-play" />
      </footer>
    </div>
  );
}
