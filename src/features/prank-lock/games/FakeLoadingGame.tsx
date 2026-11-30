'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Loader2, RefreshCw, Zap } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type LoadPhase = 'loading' | 'stuckBar' | 'bottleneckError';

/**
 * Hardcore Troll Fake Loading 99% (Zero Spoilers):
 * 1. Races to 99% and freezes with cryptic status (no hint telling you to tap the bar).
 * 2. Player must knock the dodging bar 10..13 times rapidly (decays every 500ms if slow).
 *    Decoy "Speed Boost (+50%)" and "Reload" buttons reset everything to 0%.
 * 3. Hits fake "ERROR 99.9% — Memory Overflow" with TWO tempting dark trap buttons
 *    ("Retry (Recommended)" and "Force Skip").
 *    Real solution (unspoiled): rapidly tap the dodging "99.9%" number itself 8 times
 *    before it decays!
 */
export function FakeLoadingGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.fakeLoading');
  const [phase, setPhase] = useState<LoadPhase>('loading');
  const [pct, setPct] = useState(0);
  const [knocksNeeded, setKnocksNeeded] = useState(
    () => 10 + Math.floor(Math.random() * 4)
  );
  const [knocks, setKnocks] = useState(0);
  const [barOffset, setBarOffset] = useState({ x: 0, y: 0 });
  const [numberTaps, setNumberTaps] = useState(0);
  const [numOffset, setNumOffset] = useState(0);
  const lastKnockRef = useRef(0);
  const lastNumTapRef = useRef(0);

  const resetAll = (reason: string) => {
    soundEngine.playFailBuzz();
    setPhase('loading');
    setPct(0);
    setKnocks(0);
    setBarOffset({ x: 0, y: 0 });
    setNumberTaps(0);
    setNumOffset(0);
    setKnocksNeeded(10 + Math.floor(Math.random() * 4));
    onFail(reason);
  };

  // Phase 1: Auto-fill to 99%
  useEffect(() => {
    if (phase !== 'loading') return;
    const id = window.setInterval(() => {
      setPct((prev) => {
        if (prev >= 99) {
          setPhase('stuckBar');
          return 99;
        }
        const step = prev < 75 ? 9 : prev < 93 ? 3 : 1;
        return Math.min(99, prev + step);
      });
    }, 80);
    return () => window.clearInterval(id);
  }, [phase]);

  // Phase 2: Fast decay if player pauses knocking the bar (> 500ms)
  useEffect(() => {
    if (phase !== 'stuckBar') return;
    const id = window.setInterval(() => {
      if (knocks > 0 && performance.now() - lastKnockRef.current > 500) {
        setKnocks((k) => Math.max(0, k - 1));
      }
    }, 280);
    return () => window.clearInterval(id);
  }, [phase, knocks]);

  // Phase 3: Decay number taps if player pauses (> 650ms)
  useEffect(() => {
    if (phase !== 'bottleneckError') return;
    const id = window.setInterval(() => {
      if (numberTaps > 0 && performance.now() - lastNumTapRef.current > 650) {
        setNumberTaps((n) => Math.max(0, n - 1));
      }
    }, 320);
    return () => window.clearInterval(id);
  }, [phase, numberTaps]);

  const handleKnockBar = () => {
    if (phase !== 'stuckBar') return;
    lastKnockRef.current = performance.now();
    const next = knocks + 1;
    soundEngine.playTick(500 + next * 45);
    setBarOffset({
      x: (Math.random() - 0.5) * 64,
      y: (Math.random() - 0.5) * 14,
    });
    setKnocks(next);

    if (next >= knocksNeeded) {
      soundEngine.playFakeDing();
      setBarOffset({ x: 0, y: 0 });
      setPhase('bottleneckError');
    }
  };

  const handleTapNumber = () => {
    if (phase !== 'bottleneckError') return;
    lastNumTapRef.current = performance.now();
    const next = numberTaps + 1;
    soundEngine.playTick(660 + next * 65);
    setNumOffset((Math.random() - 0.5) * 56);
    setNumberTaps(next);
    if (next >= 8) {
      setPct(100);
      setNumOffset(0);
      soundEngine.playSuccessStep();
      window.setTimeout(() => onWin(), 180);
    }
  };

  const displayPercent = () => {
    if (pct >= 100) return '100%';
    if (phase === 'bottleneckError') {
      const decimals = 90 + Math.min(9, numberTaps);
      return `99.${decimals}%`;
    }
    if (pct === 99 && knocks > 0) {
      return `99.${Math.min(8, Math.floor((knocks / knocksNeeded) * 9))}%`;
    }
    return `${pct}%`;
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <p className="text-center text-xs font-semibold text-zinc-500">
        {phase === 'bottleneckError' ? t('errorInstruction') : t('instruction')}
      </p>

      <div
        className={`mt-4 w-full overflow-hidden rounded-2xl border p-5 text-center transition-colors ${
          phase === 'bottleneckError'
            ? 'border-red-300 bg-red-50/70'
            : 'border-zinc-200 bg-zinc-50'
        }`}
      >
        <div className="flex items-center justify-center gap-2 text-zinc-900">
          {phase === 'bottleneckError' ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 animate-bounce" />
          ) : (
            <Loader2
              className={`h-5 w-5 shrink-0 ${
                pct < 100 ? 'animate-spin' : 'text-emerald-600'
              }`}
            />
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleTapNumber();
            }}
            style={{
              transform:
                phase === 'bottleneckError'
                  ? `translateX(${numOffset}px)`
                  : undefined,
            }}
            className={`rounded-xl px-3 py-1 font-mono text-3xl font-black tabular-nums transition-transform duration-100 ${
              phase === 'bottleneckError'
                ? 'cursor-pointer text-red-700 active:scale-95'
                : 'cursor-default text-zinc-900'
            }`}
          >
            {displayPercent()}
          </button>
        </div>

        {/* Knockable dodging progress bar (no spoiler text!) */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            handleKnockBar();
          }}
          style={{
            transform: `translate(${barOffset.x}px, ${barOffset.y}px)`,
          }}
          className="mx-auto mt-4 block h-7 w-4/5 overflow-hidden rounded-full border-2 border-zinc-900 bg-white p-0.5 text-left transition-transform duration-100"
          aria-label="Progress bar"
        >
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              phase === 'bottleneckError' ? 'bg-red-600' : 'bg-zinc-900'
            }`}
            style={{ width: `${pct}%` }}
          />
        </button>

        <p className="mt-3 font-mono text-[11px] font-semibold text-zinc-500">
          {phase === 'loading'
            ? t('loadingText')
            : phase === 'stuckBar'
              ? t('stuckStatus')
              : t('bottleneckStatus')}
        </p>
      </div>

      {/* Decoy Trap Buttons */}
      <div className="mt-4 grid w-full grid-cols-2 gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            resetAll(t('reloadTrapFail'));
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-extrabold transition active:scale-95 ${
            phase === 'bottleneckError'
              ? 'bg-zinc-900 text-white shadow-md hover:bg-zinc-800'
              : 'border-2 border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>
            {phase === 'bottleneckError'
              ? t('decoyRecommendedRetry')
              : t('decoyReloadButton')}
          </span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            resetAll(t('boostTrapFail'));
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-extrabold transition active:scale-95 ${
            phase === 'bottleneckError'
              ? 'border-2 border-red-200 bg-red-600 text-white shadow-md hover:bg-red-700'
              : 'bg-zinc-900 text-white shadow-sm hover:bg-zinc-800'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          <span>
            {phase === 'bottleneckError'
              ? t('decoyForceSkip')
              : t('decoyBoostButton')}
          </span>
        </button>
      </div>
    </div>
  );
}
