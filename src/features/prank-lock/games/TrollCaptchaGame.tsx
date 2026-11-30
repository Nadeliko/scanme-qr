'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ShieldCheck } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type ChallengeType = 'speed' | 'grid' | 'countdown' | 'jigsaw' | 'dontpress';

const ALL_CHALLENGES: ChallengeType[] = [
  'speed',
  'grid',
  'countdown',
  'jigsaw',
  'dontpress',
];

function pick3Challenges(): ChallengeType[] {
  return [...ALL_CHALLENGES].sort(() => Math.random() - 0.5).slice(0, 3);
}

export function TrollCaptchaGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.trollCaptcha');
  const [started, setStarted] = useState(false);
  const [queue] = useState<ChallengeType[]>(() => pick3Challenges());
  const [stepIdx, setStepIdx] = useState(0);

  // Challenge 1: Speed Test (random 18..23 clicks in 3s, button flips side at click 10)
  const [speedGoal] = useState(() => 18 + Math.floor(Math.random() * 6));
  const [clicks, setClicks] = useState(0);
  const [speedLeftMs, setSpeedLeftMs] = useState(3000);
  const speedStartRef = useRef<number | null>(null);
  const speedRafRef = useRef<number | null>(null);

  // Challenge 2: White Grid (Skip hidden in 1 of 3 random spots)
  const [skipSpot] = useState<0 | 1 | 2>(
    () => Math.floor(Math.random() * 3) as 0 | 1 | 2
  );
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);

  // Challenge 3: Reverse Countdown (dodges once when first tapped!)
  const [countdownVal, setCountdownVal] = useState(5.0);
  const [reversing, setReversing] = useState(false);
  const [numDodged, setNumDodged] = useState(false);
  const [numOffset, setNumOffset] = useState(0);

  // Challenge 4: Fake Jigsaw (target slot shifts once when you get close!)
  const [jigsawVal, setJigsawVal] = useState(12);
  const [jigsawTarget, setJigsawTarget] = useState(
    () => 55 + Math.floor(Math.random() * 25)
  );
  const [jigsawShifted, setJigsawShifted] = useState(false);

  // Challenge 5: Don't Press the Button (random 3.5..4.5s)
  const [dontPressGoal] = useState(
    () => Math.round((3.5 + Math.random() * 1.0) * 10) / 10
  );
  const [dontPressLeft, setDontPressLeft] = useState(dontPressGoal);

  const currentChallenge: ChallengeType | null = started
    ? queue[stepIdx] ?? null
    : null;

  const advanceStep = () => {
    soundEngine.playSuccessStep();
    if (stepIdx + 1 >= queue.length) {
      onWin();
      return;
    }
    setStepIdx((prev) => prev + 1);
  };

  useEffect(() => {
    return () => {
      if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
    };
  }, []);

  // Reverse Countdown effect
  useEffect(() => {
    if (currentChallenge !== 'countdown') return;
    setCountdownVal(5.0);
    setReversing(false);
    setNumDodged(false);
    setNumOffset(0);

    let val = 5.0;
    let goingUp = false;
    const id = window.setInterval(() => {
      if (!goingUp) {
        val = Math.round((val - 0.5) * 10) / 10;
        if (val <= 1.0) {
          val = 1.0;
          goingUp = true;
          setReversing(true);
          soundEngine.playFakeDing();
        }
      } else {
        val = Math.round((val + 0.5) * 10) / 10;
        soundEngine.playTick(400 + Math.min(400, val * 25));
      }
      setCountdownVal(val);
    }, 420);

    return () => window.clearInterval(id);
  }, [currentChallenge]);

  // Don't Press countdown effect
  useEffect(() => {
    if (currentChallenge !== 'dontpress') return;
    const startTs = performance.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, dontPressGoal - (performance.now() - startTs) / 1000);
      setDontPressLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        advanceStep();
      }
    }, 80);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChallenge, dontPressGoal]);

  const handleSpeedTap = () => {
    const now = performance.now();
    if (speedStartRef.current === null) {
      speedStartRef.current = now;
      const tick = (ts: number) => {
        if (speedStartRef.current === null) return;
        const left = 3000 - (ts - speedStartRef.current);
        if (left <= 0) {
          if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
          speedStartRef.current = null;
          setClicks(0);
          setSpeedLeftMs(3000);
          soundEngine.playFailBuzz();
          onFail(t('speedTimeout'));
          return;
        }
        setSpeedLeftMs(left);
        speedRafRef.current = requestAnimationFrame(tick);
      };
      speedRafRef.current = requestAnimationFrame(tick);
    }

    const next = clicks + 1;
    soundEngine.playTick(500 + next * 20);
    setClicks(next);

    if (next >= speedGoal) {
      if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
      speedStartRef.current = null;
      advanceStep();
    }
  };

  const handleJigsawChange = (val: number) => {
    setJigsawVal(val);
    if (!jigsawShifted && Math.abs(val - jigsawTarget) <= 6) {
      setJigsawShifted(true);
      soundEngine.playFakeDing();
      setJigsawTarget((prev) => (prev > 65 ? prev - 18 : prev + 16));
    }
  };

  const handleJigsawVerify = () => {
    if (Math.abs(jigsawVal - jigsawTarget) <= 3) {
      advanceStep();
    } else {
      soundEngine.playFailBuzz();
      onFail(t('jigsawMiss'));
    }
  };

  const handleForceStopNumber = () => {
    if (!reversing) {
      soundEngine.playFailBuzz();
      onFail(t('waitTooEarly'));
      return;
    }
    if (!numDodged) {
      setNumDodged(true);
      setNumOffset(Math.random() < 0.5 ? -56 : 56);
      soundEngine.playTick(820);
      return;
    }
    advanceStep();
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      {!started && (
        <div className="w-full py-6">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTick(540);
              setStarted(true);
            }}
            className="mx-auto flex w-full max-w-xs items-center justify-between rounded-2xl border-2 border-zinc-200 bg-zinc-50 px-5 py-4 text-left shadow-sm transition hover:border-zinc-900"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-zinc-400 bg-white" />
              <span className="text-sm font-bold text-zinc-900">
                {t('notRobot')}
              </span>
            </span>
            <ShieldCheck className="h-6 w-6 text-zinc-400" />
          </button>
          <p className="mt-4 text-center text-xs text-zinc-400">
            {t('checkboxHint')}
          </p>
        </div>
      )}

      {/* Challenge 1: Speed Test (button flips alignment at click 10!) */}
      {currentChallenge === 'speed' && (
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span className="font-mono text-zinc-900">
              {(speedLeftMs / 1000).toFixed(2)}s
            </span>
          </div>

          <p className="text-center text-sm font-bold text-zinc-900">
            {t('speedPromptDynamic', { count: speedGoal })}
          </p>

          <div
            className={`flex w-full transition-all ${
              clicks >= 10 ? 'justify-end' : 'justify-start'
            }`}
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleSpeedTap();
              }}
              className="flex h-32 w-3/5 flex-col items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-md transition active:scale-[0.96]"
            >
              <span className="font-mono text-3xl font-extrabold tabular-nums">
                {clicks} / {speedGoal}
              </span>
              <span className="mt-1 text-xs font-semibold text-zinc-300">
                {t('tapFast')}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Challenge 2: 9 White Tiles + randomized hidden Skip spot */}
      {currentChallenge === 'grid' && (
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>
              {skipSpot === 0 ? (
                <button
                  type="button"
                  onClick={advanceStep}
                  className="underline decoration-zinc-300 hover:text-zinc-900"
                >
                  {t('hiddenSkip')}
                </button>
              ) : (
                t('stepLabel', { step: stepIdx + 1, total: 3 })
              )}
            </span>
            {skipSpot === 1 ? (
              <button
                type="button"
                onClick={advanceStep}
                className="text-zinc-400 hover:text-zinc-900"
              >
                reCAPTCHA ({t('hiddenSkip')})
              </button>
            ) : (
              <span>reCAPTCHA</span>
            )}
          </div>

          <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 text-white">
            <p className="text-xs font-bold">{t('gridPrompt')}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-200 bg-zinc-100 p-2">
            {Array.from({ length: 9 }).map((_, idx) => {
              const checked = selectedTiles.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    soundEngine.playTick(600);
                    setSelectedTiles((prev) =>
                      prev.includes(idx)
                        ? prev.filter((x) => x !== idx)
                        : [...prev, idx]
                    );
                  }}
                  className={`relative flex aspect-square items-center justify-center rounded-lg border bg-white transition ${
                    checked
                      ? 'border-zinc-900 ring-2 ring-zinc-900/20'
                      : 'border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  {checked && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            {skipSpot === 2 ? (
              <button
                type="button"
                onClick={advanceStep}
                className="text-[11px] font-medium text-zinc-400 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
              >
                {t('hiddenSkip')}
              </button>
            ) : (
              <span className="text-[10px] text-zinc-400">{t('gridClue')}</span>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playFailBuzz();
                setSelectedTiles([]);
                onFail(t('gridTrapFail'));
              }}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
            >
              {t('verifyButton')}
            </button>
          </div>
        </div>
      )}

      {/* Challenge 3: Reverse Countdown (dodges sideways once on tap!) */}
      {currentChallenge === 'countdown' && (
        <div className="w-full space-y-4 py-2 text-center">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span>{t('verifying')}</span>
          </div>

          <p className="text-sm font-bold text-zinc-900">
            {t('countdownPrompt')}
          </p>

          <div className="flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 py-8">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleForceStopNumber();
              }}
              style={{ transform: `translateX(${numOffset}px)` }}
              className="rounded-2xl px-6 py-2 font-mono text-6xl font-extrabold tabular-nums text-zinc-900 transition-transform duration-150 hover:bg-zinc-200/60 active:scale-95"
            >
              {countdownVal.toFixed(1)}
            </button>
            <p className="mt-3 text-xs font-medium text-zinc-400">
              {reversing ? t('reversingHint') : t('pleaseWait')}
            </p>
          </div>
        </div>
      )}

      {/* Challenge 4: Troll Jigsaw Alignment */}
      {currentChallenge === 'jigsaw' && (
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span>Puzzle</span>
          </div>
          <p className="text-center text-sm font-bold text-zinc-900">
            {t('jigsawPrompt')}
          </p>

          <div className="relative h-28 w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
            {/* Target cutout */}
            <div
              className="absolute top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-dashed border-zinc-900 bg-zinc-300/70 transition-all duration-150"
              style={{ left: `${jigsawTarget}%` }}
            />
            {/* Draggable block */}
            <div
              className="absolute top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-zinc-900 text-xs font-extrabold text-white shadow-md"
              style={{ left: `${jigsawVal}%` }}
            >
              QR
            </div>
          </div>

          <input
            type="range"
            min={8}
            max={92}
            step={1}
            value={jigsawVal}
            onChange={(e) => handleJigsawChange(Number(e.target.value))}
            className="w-full accent-zinc-900"
          />

          <button
            type="button"
            onClick={handleJigsawVerify}
            className="w-full rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            {t('verifyButton')}
          </button>
        </div>
      )}

      {/* Challenge 5: Don't Press the Tempting Button */}
      {currentChallenge === 'dontpress' && (
        <div className="w-full space-y-4 py-2 text-center">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span className="font-mono text-zinc-900">
              {dontPressLeft.toFixed(1)}s
            </span>
          </div>

          <p className="text-sm font-extrabold text-zinc-900">
            {t('dontPressPrompt', { sec: dontPressGoal.toFixed(1) })}
          </p>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              soundEngine.playFailBuzz();
              setDontPressLeft(dontPressGoal);
              onFail(t('dontPressFail'));
            }}
            className="w-full animate-pulse rounded-2xl bg-zinc-900 px-5 py-5 text-sm font-extrabold text-white shadow-md active:scale-95"
          >
            {t('dontPressTrapButton')}
          </button>
        </div>
      )}
    </div>
  );
}
