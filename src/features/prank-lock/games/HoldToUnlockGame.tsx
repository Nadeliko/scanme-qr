'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, CheckCircle2, Fingerprint } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type MovePattern = 'circle' | 'figure8' | 'zigzag';

interface HoldRoundConfig {
  firstGoalSec: number; // 6.5 .. 8.5s -> triggers FAKE 100%!
  extraSec: number; // 3.0s rollback continuation
  moveStartSec: number; // 2.0 .. 3.0s
  reverseAtSec: number; // 4.0 .. 5.5s
  pattern: MovePattern;
  dir: 1 | -1;
}

function createHoldConfig(): HoldRoundConfig {
  const patterns: MovePattern[] = ['circle', 'figure8', 'zigzag'];
  return {
    firstGoalSec: Math.round((6.5 + Math.random() * 2.0) * 10) / 10,
    extraSec: 3.0,
    moveStartSec: 2.0 + Math.random() * 1.0,
    reverseAtSec: 4.0 + Math.random() * 1.5,
    pattern: patterns[Math.floor(Math.random() * patterns.length)],
    dir: Math.random() < 0.5 ? 1 : -1,
  };
}

export function HoldToUnlockGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.holdUnlock');
  const [config, setConfig] = useState<HoldRoundConfig>(() => createHoldConfig());
  const [holding, setHolding] = useState(false);
  const [displayPct, setDisplayPct] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [phaseBanner, setPhaseBanner] = useState<
    'none' | 'warn' | 'fakePopup' | 'fake100' | 'sike'
  >('none');

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const holdingRef = useRef(false);
  const startRef = useRef(0);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const configRef = useRef(config);
  const flagsRef = useRef({
    warned: false,
    reversed: false,
    popupShown: false,
    fake100Shown: false,
    sikeShown: false,
  });

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const resetHold = (triggerFail: boolean, reason?: string) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdingRef.current = false;
    setHolding(false);
    setElapsed(0);
    setDisplayPct(0);
    setPos({ x: 50, y: 50 });
    setPhaseBanner('none');
    flagsRef.current = {
      warned: false,
      reversed: false,
      popupShown: false,
      fake100Shown: false,
      sikeShown: false,
    };
    pointerPosRef.current = null;

    if (triggerFail) {
      const nextCfg = createHoldConfig();
      configRef.current = nextCfg;
      setConfig(nextCfg);
      soundEngine.playFailBuzz();
      onFail(reason);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHolding = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    soundEngine.playTick(520);
    holdingRef.current = true;
    setHolding(true);
    startRef.current = performance.now();
    pointerPosRef.current = { x: e.clientX, y: e.clientY };
    flagsRef.current = {
      warned: false,
      reversed: false,
      popupShown: false,
      fake100Shown: false,
      sikeShown: false,
    };

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const cfg = configRef.current;
      const fake100Duration = 0.45;
      const totalRequired = cfg.firstGoalSec + fake100Duration + cfg.extraSec;
      const sec = (now - startRef.current) / 1000;
      setElapsed(sec);

      // Warning 0.9s before moving
      if (sec >= cfg.moveStartSec - 0.9 && !flagsRef.current.warned) {
        flagsRef.current.warned = true;
        soundEngine.playTick(740);
        setPhaseBanner('warn');
      }

      // Fake system popup bait at ~72% of firstGoalSec
      if (sec >= cfg.firstGoalSec * 0.72 && !flagsRef.current.popupShown) {
        flagsRef.current.popupShown = true;
        soundEngine.playTick(880);
        setPhaseBanner('fakePopup');
      }

      // Compute displayed percentage (including Fake 100% -> Rollback to 70%!)
      if (sec < cfg.firstGoalSec) {
        setDisplayPct(Math.min(98, Math.floor((sec / cfg.firstGoalSec) * 99)));
      } else if (sec < cfg.firstGoalSec + fake100Duration) {
        setDisplayPct(100);
        if (!flagsRef.current.fake100Shown) {
          flagsRef.current.fake100Shown = true;
          soundEngine.playFakeDing();
          setPhaseBanner('fake100');
        }
      } else {
        if (!flagsRef.current.sikeShown) {
          flagsRef.current.sikeShown = true;
          soundEngine.playFailBuzz();
          setPhaseBanner('sike');
        }
        const extraProgress =
          (sec - (cfg.firstGoalSec + fake100Duration)) / cfg.extraSec;
        setDisplayPct(Math.min(100, Math.floor(70 + extraProgress * 30)));
      }

      // Movement with sudden mid-way reverse!
      if (sec >= cfg.moveStartSec) {
        const dt = sec - cfg.moveStartSec;
        const ramp = Math.min(1, dt / 1.2);
        const reversed = sec >= cfg.reverseAtSec;
        if (reversed && !flagsRef.current.reversed) {
          flagsRef.current.reversed = true;
          soundEngine.playTick(360);
        }
        const effectiveDt = reversed
          ? (cfg.reverseAtSec - cfg.moveStartSec) -
            (sec - cfg.reverseAtSec) * 1.15
          : dt;
        const ampX = 29 * ramp;
        const ampY = 25 * ramp;
        const speed = flagsRef.current.sikeShown ? 0.95 : 0.78;

        let nextX = 50;
        let nextY = 50;
        if (cfg.pattern === 'circle') {
          nextX = 50 + Math.sin(effectiveDt * speed * 1.4 * cfg.dir) * ampX;
          nextY =
            50 +
            (1 - Math.cos(effectiveDt * speed * 1.4)) * (ampY * 0.8) -
            ampY * 0.35;
        } else if (cfg.pattern === 'figure8') {
          nextX = 50 + Math.sin(effectiveDt * speed * 1.35 * cfg.dir) * ampX;
          nextY = 50 + Math.sin(effectiveDt * speed * 2.5) * (ampY * 0.75);
        } else {
          nextX = 50 + Math.sin(effectiveDt * speed * 1.75 * cfg.dir) * ampX;
          nextY = 50 + Math.cos(effectiveDt * speed * 1.0) * ampY * 0.8;
        }
        setPos({ x: nextX, y: nextY });

        // Fair touch check
        if (btnRef.current && pointerPosRef.current) {
          const rect = btnRef.current.getBoundingClientRect();
          const pad = 22;
          const px = pointerPosRef.current.x;
          const py = pointerPosRef.current.y;
          const inside =
            px >= rect.left - pad &&
            px <= rect.right + pad &&
            py >= rect.top - pad &&
            py <= rect.bottom + pad;
          if (!inside) {
            resetHold(true, t('driftedOff'));
            return;
          }
        }
      }

      if (sec >= totalRequired) {
        holdingRef.current = false;
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        soundEngine.playSuccessStep();
        onWin();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!holdingRef.current) return;
    pointerPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUpOrCancel = () => {
    if (!holdingRef.current) return;
    const fellForFake100 = phaseBanner === 'fake100';
    resetHold(
      true,
      fellForFake100
        ? t('fellForFake100')
        : t('releasedEarly', { time: elapsed.toFixed(1) })
    );
  };

  const progress = Math.min(1, displayPct / 100);
  const isShrunk = phaseBanner === 'sike';
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instructionDynamic', { sec: config.firstGoalSec.toFixed(1) })}</span>
        <span className="font-mono font-bold text-zinc-900">{displayPct}%</span>
      </div>

      {/* Arena */}
      <div className="relative mt-4 h-72 w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50">
        {phaseBanner === 'warn' && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-20 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-center text-xs font-bold text-zinc-800 shadow-sm">
            {t('moveWarning')}
          </div>
        )}

        {/* Fake System Pop-up Bait (don't lift finger to tap it!) */}
        {phaseBanner === 'fakePopup' && (
          <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-left shadow-md">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              {t('fakePopupText')}
            </span>
            <span className="shrink-0 rounded-md bg-amber-900 px-2 py-0.5 text-[10px] font-bold text-white">
              {t('fakePopupClose')}
            </span>
          </div>
        )}

        {/* Fake 100% Unlocked Flash! */}
        {phaseBanner === 'fake100' && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-20 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4" />
            <span>{t('fake100Flash')}</span>
          </div>
        )}

        {/* Rollback Sike! */}
        {phaseBanner === 'sike' && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-20 animate-bounce rounded-xl bg-zinc-900 px-3 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
            {t('sikeRollback')}
          </div>
        )}

        <button
          ref={btnRef}
          type="button"
          onPointerDown={startHolding}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          className="absolute flex items-center justify-center rounded-full bg-white shadow-lg transition-[width,height] duration-200 focus:outline-none"
          style={{
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            width: isShrunk ? '68px' : '94px',
            height: isShrunk ? '68px' : '94px',
            transform: 'translate(-50%, -50%)',
          }}
          aria-label={t('holdLabel')}
        >
          <svg
            viewBox="0 0 92 92"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="#e4e4e7"
              strokeWidth="6"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke={phaseBanner === 'fake100' ? '#10b981' : '#09090b'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="pointer-events-none flex flex-col items-center text-zinc-900">
            <Fingerprint className={isShrunk ? 'h-5 w-5' : 'h-6 w-6'} />
            <span className="mt-0.5 font-mono text-[10px] font-extrabold">
              {holding ? `${displayPct}%` : t('holdLabel')}
            </span>
          </span>
        </button>
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {t('phaseHint')}
      </p>
    </div>
  );
}
