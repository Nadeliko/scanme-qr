'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Radar } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

const MAX_TAPS = 8;

function randomTarget() {
  return {
    x: 16 + Math.random() * 68,
    y: 16 + Math.random() * 68,
  };
}

/**
 * Hard #1: Invisible Radar Hunt
 * Hidden invisible target in the arena. Tapping gives Hot/Cold radar feedback.
 * Troll Twist: The FIRST time you find it, it teleports once ("Almost! Moved!") — find it a 2nd time to win!
 */
export function InvisibleTargetGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.invisibleTarget');
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [target, setTarget] = useState(() => randomTarget());
  const [foundOnce, setFoundOnce] = useState(false);
  const [tapsLeft, setTapsLeft] = useState(MAX_TAPS);
  const [lastPing, setLastPing] = useState<{
    x: number;
    y: number;
    temp: 'cold' | 'warm' | 'hot' | 'fire';
  } | null>(null);

  const handleArenaTap = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const arena = arenaRef.current;
    if (!arena) return;
    const rect = arena.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const dist = Math.hypot(x - target.x, y - target.y);

    // Hit! (within 13% radius)
    if (dist <= 13) {
      if (!foundOnce) {
        // Troll twist: teleport once!
        setFoundOnce(true);
        setTarget(randomTarget());
        setTapsLeft(MAX_TAPS);
        setLastPing(null);
        soundEngine.playFakeDing();
        onFail(t('escapedOnce'));
        return;
      }
      soundEngine.playSuccessStep();
      onWin();
      return;
    }

    const temp: 'cold' | 'warm' | 'hot' | 'fire' =
      dist <= 22 ? 'fire' : dist <= 36 ? 'hot' : dist <= 54 ? 'warm' : 'cold';

    soundEngine.playTick(
      temp === 'fire' ? 920 : temp === 'hot' ? 720 : temp === 'warm' ? 520 : 340
    );
    setLastPing({ x, y, temp });

    const nextLeft = tapsLeft - 1;
    if (nextLeft <= 0) {
      soundEngine.playFailBuzz();
      setFoundOnce(false);
      setTarget(randomTarget());
      setTapsLeft(MAX_TAPS);
      setLastPing(null);
      onFail(t('outOfTaps'));
      return;
    }
    setTapsLeft(nextLeft);
  };

  const pingColor =
    lastPing?.temp === 'fire'
      ? 'border-red-600 bg-red-500/20 text-red-700'
      : lastPing?.temp === 'hot'
        ? 'border-orange-500 bg-orange-400/20 text-orange-700'
        : lastPing?.temp === 'warm'
          ? 'border-amber-400 bg-amber-300/20 text-amber-800'
          : 'border-sky-400 bg-sky-300/20 text-sky-700';

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{foundOnce ? t('round2Instruction') : t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {t('tapsLeft', { count: tapsLeft })}
        </span>
      </div>

      <div
        ref={arenaRef}
        onPointerDown={handleArenaTap}
        className="relative mt-4 flex h-64 w-full cursor-crosshair items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50"
      >
        {!lastPing && (
          <div className="pointer-events-none flex flex-col items-center text-zinc-400">
            <Radar className="h-7 w-7 animate-pulse" />
            <span className="mt-1.5 text-xs font-semibold">{t('tapAnywhere')}</span>
          </div>
        )}

        {lastPing && (
          <div
            className={`pointer-events-none absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[10px] font-extrabold ${pingColor}`}
            style={{ left: `${lastPing.x}%`, top: `${lastPing.y}%` }}
          >
            {t(`temp.${lastPing.temp}`)}
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {t('radarHint')}
      </p>
    </div>
  );
}
