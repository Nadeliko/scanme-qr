'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

interface PadDef {
  id: number;
  label: string;
  baseClass: string;
  litClass: string;
  freq: number;
}

const INITIAL_PADS: PadDef[] = [
  {
    id: 0,
    label: 'A',
    baseClass: 'bg-zinc-900 text-white',
    litClass: 'bg-emerald-500 text-white scale-95 ring-4 ring-emerald-300',
    freq: 440,
  },
  {
    id: 1,
    label: 'B',
    baseClass: 'bg-zinc-800 text-white',
    litClass: 'bg-sky-500 text-white scale-95 ring-4 ring-sky-300',
    freq: 554,
  },
  {
    id: 2,
    label: 'C',
    baseClass: 'bg-zinc-700 text-white',
    litClass: 'bg-amber-500 text-white scale-95 ring-4 ring-amber-300',
    freq: 659,
  },
  {
    id: 3,
    label: 'D',
    baseClass: 'bg-zinc-600 text-white',
    litClass: 'bg-rose-500 text-white scale-95 ring-4 ring-rose-300',
    freq: 880,
  },
];

const TOTAL_ROUNDS = 5;
const ROUND_LENGTHS = [2, 3, 4, 5, 6]; // Grows from 2 -> 6 items across 5 rounds!

function createSequence(len: number): number[] {
  return Array.from({ length: len }, () => Math.floor(Math.random() * 4));
}

function swapTwoPads(list: PadDef[]): PadDef[] {
  const copy = [...list];
  const i = Math.floor(Math.random() * 4);
  const j = (i + 1 + Math.floor(Math.random() * 3)) % 4;
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

/**
 * Upgraded Troll Simon Memory:
 * 5 progressive rounds (lengths 2 -> 3 -> 4 -> 5 -> 6).
 * During the player's input phase, 2 pads SWAP positions EVERY 1.0 SECOND!
 */
export function SimonTrollGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.simonTroll');
  const [roundIdx, setRoundIdx] = useState(0); // 0..4
  const [sequence, setSequence] = useState<number[]>(() =>
    createSequence(ROUND_LENGTHS[0])
  );
  const [pads, setPads] = useState<PadDef[]>(INITIAL_PADS);
  const [phase, setPhase] = useState<'watching' | 'input'>('watching');
  const [litId, setLitId] = useState<number | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [attempt, setAttempt] = useState(0);

  // Playback sequence for current round
  useEffect(() => {
    let cancelled = false;
    setPads(INITIAL_PADS);
    setPhase('watching');
    setInputIdx(0);

    const timers: number[] = [];
    const stepMs = 580;

    sequence.forEach((padId, step) => {
      const tOn = window.setTimeout(() => {
        if (cancelled) return;
        setLitId(padId);
        soundEngine.playTick(INITIAL_PADS[padId].freq);
      }, 420 + step * stepMs);

      const tOff = window.setTimeout(() => {
        if (cancelled) return;
        setLitId(null);
      }, 420 + step * stepMs + 360);

      timers.push(tOn, tOff);
    });

    const tReady = window.setTimeout(() => {
      if (cancelled) return;
      setPads((prev) => swapTwoPads(prev));
      soundEngine.playFakeDing();
      setPhase('input');
    }, 420 + sequence.length * stepMs + 160);

    timers.push(tReady);
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [sequence, attempt]);

  // Swap 2 pads EVERY 1.0 SECOND while player is inputting!
  useEffect(() => {
    if (phase !== 'input') return;
    const id = window.setInterval(() => {
      setPads((prev) => swapTwoPads(prev));
      soundEngine.playTick(320);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const handlePadTap = (pad: PadDef) => {
    if (phase !== 'input') return;
    setLitId(pad.id);
    window.setTimeout(() => setLitId(null), 160);

    if (pad.id !== sequence[inputIdx]) {
      soundEngine.playFailBuzz();
      setRoundIdx(0);
      setSequence(createSequence(ROUND_LENGTHS[0]));
      setAttempt((a) => a + 1);
      onFail(t('wrongOrder'));
      return;
    }

    soundEngine.playTick(pad.freq);
    const nextInput = inputIdx + 1;
    if (nextInput >= sequence.length) {
      const nextRound = roundIdx + 1;
      if (nextRound >= TOTAL_ROUNDS) {
        soundEngine.playSuccessStep();
        onWin();
        return;
      }
      soundEngine.playSuccessStep();
      setRoundIdx(nextRound);
      setSequence(createSequence(ROUND_LENGTHS[nextRound]));
      return;
    }
    setInputIdx(nextInput);
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>
          {t('roundCounter', { current: roundIdx + 1, total: TOTAL_ROUNDS })} ·{' '}
          {phase === 'watching' ? t('watching') : t('yourTurn')}
        </span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {inputIdx} / {sequence.length}
        </span>
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-3">
        {pads.map((pad) => {
          const isLit = litId === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={phase !== 'input'}
              onPointerDown={(e) => {
                e.preventDefault();
                handlePadTap(pad);
              }}
              className={`flex h-28 items-center justify-center rounded-2xl text-2xl font-black shadow-sm transition-all duration-150 ${
                isLit ? pad.litClass : pad.baseClass
              } ${
                phase !== 'input'
                  ? 'cursor-default opacity-90'
                  : 'active:scale-95'
              }`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {t('swapEverySecHint')}
      </p>
    </div>
  );
}
