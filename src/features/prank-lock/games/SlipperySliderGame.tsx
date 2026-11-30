'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type TrafficLight = 'green' | 'yellow' | 'red';

interface SliderRoundConfig {
  flipsRequired: number; // 1 or 2 flips
  oilPull: number;
  greenMs: number;
  redMs: number;
}

function createSliderConfig(): SliderRoundConfig {
  return {
    flipsRequired: Math.random() < 0.5 ? 2 : 1,
    oilPull: 0.45 + Math.random() * 0.25,
    greenMs: 1600 + Math.floor(Math.random() * 700),
    redMs: 1050 + Math.floor(Math.random() * 450),
  };
}

export function SlipperySliderGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.slipperySlider');
  const [config, setConfig] = useState<SliderRoundConfig>(() => createSliderConfig());
  const [progress, setProgress] = useState(0);
  const [direction, setDirection] = useState<'right' | 'left'>('right');
  const [flipsDone, setFlipsDone] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [light, setLight] = useState<TrafficLight>('green');
  const [holdGoalPct, setHoldGoalPct] = useState(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const progressRef = useRef(0);
  const directionRef = useRef<'right' | 'left'>('right');
  const flipsDoneRef = useRef(0);
  const configRef = useRef(config);
  const lightRef = useRef<TrafficLight>('green');
  const redFreezeAnchorRef = useRef<number | null>(null);
  const lastMoveTimeRef = useRef(0);
  const goalHoldStartRef = useRef<number | null>(null);
  const kickTriggeredRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const wonRef = useRef(false);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const resetRound = (reason: string) => {
    draggingRef.current = false;
    setDragging(false);
    directionRef.current = 'right';
    setDirection('right');
    flipsDoneRef.current = 0;
    setFlipsDone(0);
    progressRef.current = 0;
    setProgress(0);
    goalHoldStartRef.current = null;
    setHoldGoalPct(0);
    kickTriggeredRef.current = false;
    redFreezeAnchorRef.current = null;
    const nextCfg = createSliderConfig();
    configRef.current = nextCfg;
    setConfig(nextCfg);
    soundEngine.playFailBuzz();
    onFail(reason);
  };

  // Red Light / Green Light cycle
  useEffect(() => {
    let timerId = 0;
    let cancelled = false;

    const scheduleNext = (current: TrafficLight) => {
      if (cancelled) return;
      const cfg = configRef.current;
      const delay =
        current === 'green'
          ? cfg.greenMs
          : current === 'yellow'
            ? 480
            : cfg.redMs;

      timerId = window.setTimeout(() => {
        if (cancelled) return;
        const next: TrafficLight =
          current === 'green' ? 'yellow' : current === 'yellow' ? 'red' : 'green';
        lightRef.current = next;
        setLight(next);
        if (next === 'yellow') {
          soundEngine.playTick(700);
        } else if (next === 'red') {
          redFreezeAnchorRef.current = progressRef.current;
          soundEngine.playTick(280);
        } else {
          redFreezeAnchorRef.current = null;
          soundEngine.playTick(600);
        }
        scheduleNext(next);
      }, delay);
    };

    scheduleNext('green');
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);

  // Continuous oil pull-back + goal hold physics
  useEffect(() => {
    const step = () => {
      if (wonRef.current) return;
      const now = performance.now();
      const idleMs = now - lastMoveTimeRef.current;
      const cfg = configRef.current;
      const dir = directionRef.current;
      const p = progressRef.current;
      const curLight = lightRef.current;

      const atFinalGoal =
        flipsDoneRef.current >= cfg.flipsRequired &&
        ((dir === 'right' && p >= 93) || (dir === 'left' && p <= 7));

      if (draggingRef.current && atFinalGoal) {
        if (!kickTriggeredRef.current && curLight !== 'red') {
          kickTriggeredRef.current = true;
          soundEngine.playTick(320);
          progressRef.current = dir === 'right' ? 82 : 18;
          setProgress(progressRef.current);
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        if (goalHoldStartRef.current === null) {
          goalHoldStartRef.current = now;
        }
        const heldMs = now - goalHoldStartRef.current;
        setHoldGoalPct(Math.min(100, (heldMs / 550) * 100));
        if (heldMs >= 550) {
          wonRef.current = true;
          draggingRef.current = false;
          setDragging(false);
          soundEngine.playSuccessStep();
          onWin();
          return;
        }
      } else {
        goalHoldStartRef.current = null;
        setHoldGoalPct(0);

        // During Red Light, freeze oil pull-back if holding so player can fairly hold still!
        if (curLight === 'red' && draggingRef.current) {
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        const pull = !draggingRef.current
          ? 2.8
          : idleMs > 90
            ? 1.4
            : cfg.oilPull;

        if (dir === 'right' && p > 0) {
          progressRef.current = Math.max(0, p - pull);
          setProgress(progressRef.current);
        } else if (dir === 'left' && p < 100) {
          progressRef.current = Math.min(100, p + pull);
          setProgress(progressRef.current);
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track || wonRef.current) return;
    const rect = track.getBoundingClientRect();
    const handleW = 52;
    const usable = Math.max(1, rect.width - handleW);
    const rawPct = ((clientX - rect.left - handleW / 2) / usable) * 100;
    const clamped = Math.max(0, Math.min(100, rawPct));

    // RED LIGHT CHECK: moving more than 4.5% during Red Light resets immediately!
    if (lightRef.current === 'red') {
      const anchor = redFreezeAnchorRef.current ?? progressRef.current;
      if (Math.abs(clamped - anchor) > 4.5) {
        resetRound(t('redLightFail'));
      }
      return;
    }

    const blended = progressRef.current + (clamped - progressRef.current) * 0.55;
    progressRef.current = blended;
    lastMoveTimeRef.current = performance.now();
    setProgress(blended);

    const cfg = configRef.current;
    const dir = directionRef.current;

    if (flipsDoneRef.current < cfg.flipsRequired) {
      if (dir === 'right' && blended >= 94) {
        flipsDoneRef.current += 1;
        setFlipsDone(flipsDoneRef.current);
        directionRef.current = 'left';
        setDirection('left');
        progressRef.current = 96;
        setProgress(96);
        soundEngine.playFakeDing();
        onFail(t('flippedTaunt'));
      } else if (dir === 'left' && blended <= 6) {
        flipsDoneRef.current += 1;
        setFlipsDone(flipsDoneRef.current);
        directionRef.current = 'right';
        setDirection('right');
        progressRef.current = 4;
        setProgress(4);
        soundEngine.playFakeDing();
        onFail(t('flippedAgainTaunt'));
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    lastMoveTimeRef.current = performance.now();
    if (lightRef.current === 'red') {
      redFreezeAnchorRef.current = progressRef.current;
    }
    soundEngine.playTick(480);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    goalHoldStartRef.current = null;
    setHoldGoalPct(0);
    soundEngine.playFailBuzz();
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      {/* Traffic Light Indicator */}
      <div
        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors ${
          light === 'red'
            ? 'border-red-500 bg-red-600 text-white'
            : light === 'yellow'
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              light === 'red'
                ? 'bg-white animate-ping'
                : light === 'yellow'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
          />
          {light === 'red'
            ? t('lightRed')
            : light === 'yellow'
              ? t('lightYellow')
              : t('lightGreen')}
        </span>
        <span className="font-mono text-[11px]">
          {flipsDone}/{config.flipsRequired}
        </span>
      </div>

      <p className="mt-3 text-center text-xs font-medium text-zinc-500">
        {flipsDone > 0
          ? direction === 'left'
            ? t('flippedInstruction')
            : t('flippedRightInstruction')
          : t('instruction')}
      </p>

      <div className="mt-4 w-full py-4">
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative flex h-16 w-full cursor-grab items-center overflow-hidden rounded-2xl border-2 p-1 transition-colors ${
            light === 'red'
              ? 'border-red-500 bg-red-50'
              : 'border-zinc-300 bg-zinc-100'
          } ${dragging ? 'cursor-grabbing' : ''}`}
        >
          <div className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
            {direction === 'left' ? (
              <>
                <ArrowLeft className="h-4 w-4 animate-pulse text-zinc-900" />
                <span className="text-zinc-800">{t('slideBackLabel')}</span>
              </>
            ) : (
              <>
                <span>{t('slideLabel')}</span>
                <ArrowRight className="h-4 w-4 animate-pulse" />
              </>
            )}
          </div>

          <div
            className={`pointer-events-none absolute top-1 bottom-1 z-20 flex items-center justify-center rounded-xl text-white shadow-md transition-colors ${
              light === 'red' ? 'bg-red-600' : 'bg-zinc-900'
            }`}
            style={{
              left: `calc(${progress}% - ${(progress / 100) * 56}px + 4px)`,
              width: '52px',
            }}
          >
            <GripVertical className="h-5 w-5" />
          </div>
        </div>

        {holdGoalPct > 0 && (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full bg-emerald-600 transition-all duration-75"
              style={{ width: `${holdGoalPct}%` }}
            />
          </div>
        )}

        <div className="mt-3 flex items-center justify-between font-mono text-[11px] font-semibold text-zinc-400">
          <span>{direction === 'left' ? t('goalHere') : '0%'}</span>
          <span>{direction === 'right' ? t('goalHere') : '0%'}</span>
        </div>
      </div>
    </div>
  );
}
