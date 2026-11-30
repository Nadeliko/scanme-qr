'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type ColorKey = 'red' | 'blue' | 'green' | 'amber';

interface ColorDef {
  key: ColorKey;
  en: string;
  th: string;
  hex: string;
  btnClass: string;
}

const COLORS: ColorDef[] = [
  { key: 'red', en: 'RED', th: 'สีแดง', hex: '#dc2626', btnClass: 'bg-red-600 text-white' },
  { key: 'blue', en: 'BLUE', th: 'สีน้ำเงิน', hex: '#2563eb', btnClass: 'bg-blue-600 text-white' },
  { key: 'green', en: 'GREEN', th: 'สีเขียว', hex: '#16a34a', btnClass: 'bg-green-600 text-white' },
  { key: 'amber', en: 'YELLOW', th: 'สีเหลือง', hex: '#d97706', btnClass: 'bg-amber-500 text-white' },
];

interface LiarRound {
  word: ColorDef;
  ink: ColorDef;
  mode: 'ink' | 'word'; // randomly asks for INK color or WORD meaning!
  choices: ColorDef[];
}

function createRound(): LiarRound {
  const word = COLORS[Math.floor(Math.random() * COLORS.length)];
  const otherColors = COLORS.filter((c) => c.key !== word.key);
  const ink = otherColors[Math.floor(Math.random() * otherColors.length)];
  const mode: 'ink' | 'word' = Math.random() < 0.6 ? 'ink' : 'word';
  const choices = [...COLORS].sort(() => Math.random() - 0.5);
  return { word, ink, mode, choices };
}

const TOTAL_ROUNDS = 5;

/**
 * Easy #2: Color Liar (Stroop Troll)
 * Word says "RED" in BLUE ink — randomly asks to tap the INK color or the WORD meaning!
 */
export function ColorLiarGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.colorLiar');
  const locale = useLocale();
  const isThai = locale === 'th';

  const [score, setScore] = useState(0);
  const [round, setRound] = useState<LiarRound>(() => createRound());

  const handlePick = (picked: ColorKey) => {
    const expected = round.mode === 'ink' ? round.ink.key : round.word.key;
    if (picked !== expected) {
      soundEngine.playFailBuzz();
      setScore(0);
      setRound(createRound());
      onFail(t('wrongPick'));
      return;
    }

    const next = score + 1;
    soundEngine.playTick(540 + next * 75);
    if (next >= TOTAL_ROUNDS) {
      soundEngine.playSuccessStep();
      onWin();
      return;
    }
    setScore(next);
    setRound(createRound());
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {score} / {TOTAL_ROUNDS}
        </span>
      </div>

      <div className="mt-4 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-6 text-center">
        <span
          className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold ${
            round.mode === 'ink'
              ? 'bg-zinc-900 text-white'
              : 'border border-zinc-900 bg-white text-zinc-900'
          }`}
        >
          {round.mode === 'ink' ? t('pickInkPrompt') : t('pickWordPrompt')}
        </span>

        <p
          className="mt-4 text-4xl font-black tracking-wide"
          style={{ color: round.ink.hex }}
        >
          {isThai ? round.word.th : round.word.en}
        </p>
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
        {round.choices.map((c) => (
          <button
            key={c.key}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handlePick(c.key);
            }}
            className={`min-h-[48px] rounded-xl px-4 py-3 text-sm font-extrabold shadow-sm transition active:scale-95 ${c.btnClass}`}
          >
            {isThai ? c.th : c.en}
          </button>
        ))}
      </div>
    </div>
  );
}
