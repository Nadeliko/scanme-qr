'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Play, Square } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

export function BlindTimerGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.blindTimer');
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [lastResult, setLastResult] = useState<number | null>(null);
  const [baitFlashed, setBaitFlashed] = useState(false);

  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const dingPlayedRef = useRef(false);
  // Randomized vanish time between 1.30s and 4.40s (always gone before 4.50s)
  const vanishAtRef = useRef<number>(2.5);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const handleToggle = () => {
    if (!running) {
      soundEngine.playTick(540);
      setLastResult(null);
      setBaitFlashed(false);
      setElapsed(0);
      dingPlayedRef.current = false;
      vanishAtRef.current = 1.3 + Math.random() * 3.1; // 1.30s .. 4.40s (< 4.50s)
      startRef.current = performance.now();
      setRunning(true);

      const tick = (now: number) => {
        const sec = (now - startRef.current) / 1000;
        setElapsed(sec);

        if (sec >= 4.2 && !dingPlayedRef.current) {
          dingPlayedRef.current = true;
          soundEngine.playFakeDing();
          setBaitFlashed(true);
          window.setTimeout(() => setBaitFlashed(false), 320);
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    // Stop and evaluate
    stopLoop();
    const finalSec = (performance.now() - startRef.current) / 1000;
    setElapsed(finalSec);
    setRunning(false);
    setLastResult(finalSec);

    if (finalSec >= 4.9 && finalSec <= 5.1) {
      soundEngine.playSuccessStep();
      onWin();
    } else {
      soundEngine.playFailBuzz();
      onFail(t('stoppedAt', { time: finalSec.toFixed(2) }));
    }
  };

  // Smooth fade-out ending at randomized vanishAt (< 4.50s) while running
  const vanishAt = vanishAtRef.current;
  const fadeStart = Math.max(0.6, vanishAt - 0.55);
  let displayOpacity = 1;
  if (running) {
    if (elapsed >= vanishAt) {
      displayOpacity = 0;
    } else if (elapsed > fadeStart) {
      displayOpacity = Math.max(
        0,
        1 - (elapsed - fadeStart) / (vanishAt - fadeStart)
      );
    }
  }

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <p className="text-center text-xs font-medium text-zinc-500">
        {t('instruction')}
      </p>

      {/* Timer Display Arena */}
      <div
        className={`relative mt-5 flex h-36 w-full flex-col items-center justify-center rounded-2xl border transition-colors duration-150 ${
          baitFlashed
            ? 'border-zinc-900 bg-zinc-900 text-white'
            : 'border-zinc-200 bg-zinc-50 text-zinc-900'
        }`}
      >
        <span
          className="font-mono text-5xl font-extrabold tracking-tight tabular-nums transition-opacity duration-75"
          style={{ opacity: displayOpacity }}
        >
          {elapsed.toFixed(2)}s
        </span>

        {running && elapsed >= vanishAt && (
          <span className="absolute text-xs font-semibold tracking-widest text-zinc-400">
            {t('blindHint')}
          </span>
        )}

        {lastResult !== null && !running && (
          <span className="mt-2 rounded-full bg-zinc-200/80 px-3 py-0.5 text-[11px] font-bold text-zinc-700">
            {t('stoppedAt', { time: lastResult.toFixed(2) })}
          </span>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          handleToggle();
        }}
        className={`mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold tracking-wide transition active:scale-[0.98] ${
          running
            ? 'bg-zinc-900 text-white shadow-md hover:bg-zinc-800'
            : 'border-2 border-zinc-900 bg-white text-zinc-900 hover:bg-zinc-50'
        }`}
      >
        {running ? (
          <>
            <Square className="h-4 w-4 fill-current" />
            <span>{t('stopButton')}</span>
          </>
        ) : (
          <>
            <Play className="h-4 w-4 fill-current" />
            <span>{t('startButton')}</span>
          </>
        )}
      </button>

      <p className="mt-3 text-[11px] text-zinc-400">{t('targetRange')}</p>
    </div>
  );
}
