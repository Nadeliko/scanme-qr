'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

interface MathQuestion {
  prompt: string;
  answer: number;
  choices: number[];
  isTroll?: boolean;
}

function createQuestion(stage: number): MathQuestion {
  if (stage === 3) {
    // Final stage troll: deceptive easy sum under pressure with close decoys
    const a = 2 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 6);
    const answer = a + b;
    const decoys = new Set<number>([answer, a * b, answer + 1, answer - 1]);
    while (decoys.size < 4) decoys.add(answer + Math.floor(Math.random() * 5) + 2);
    return {
      prompt: `${a} + ${b} × 1 = ?`,
      answer,
      choices: Array.from(decoys).sort(() => Math.random() - 0.5),
      isTroll: true,
    };
  }

  const a = 4 + Math.floor(Math.random() * 14);
  const b = 3 + Math.floor(Math.random() * 11);
  const isSub = Math.random() < 0.45;
  const prompt = isSub ? `${a + b} − ${b} = ?` : `${a} + ${b} = ?`;
  const answer = isSub ? a : a + b;
  const set = new Set<number>([answer, answer + 1, answer - 1, answer + 2]);
  return {
    prompt,
    answer,
    choices: Array.from(set).sort(() => Math.random() - 0.5),
  };
}

const TOTAL_STAGES = 4;
const TIME_PER_Q = 4.0;

/**
 * Medium #1: Troll Speed Math
 * 4 quick math questions (4.0s each) where choices shuffle mid-countdown!
 */
export function ReverseMathGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.reverseMath');
  const [stage, setStage] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() => createQuestion(0));
  const [timeLeft, setTimeLeft] = useState(TIME_PER_Q);

  useEffect(() => {
    const start = performance.now();
    let shuffledOnce = false;

    const id = window.setInterval(() => {
      const left = Math.max(0, TIME_PER_Q - (performance.now() - start) / 1000);
      setTimeLeft(left);

      // Troll twist: shuffle answer positions at 2.2s left!
      if (left <= 2.2 && !shuffledOnce) {
        shuffledOnce = true;
        soundEngine.playTick(740);
        setQuestion((prev) => ({
          ...prev,
          choices: [...prev.choices].sort(() => Math.random() - 0.5),
        }));
      }

      if (left <= 0) {
        window.clearInterval(id);
        soundEngine.playFailBuzz();
        setStage(0);
        setQuestion(createQuestion(0));
        setTimeLeft(TIME_PER_Q);
        onFail(t('timeout'));
      }
    }, 80);

    return () => window.clearInterval(id);
  }, [stage, onFail, t]);

  const handleAnswer = (val: number) => {
    if (val !== question.answer) {
      soundEngine.playFailBuzz();
      setStage(0);
      setQuestion(createQuestion(0));
      setTimeLeft(TIME_PER_Q);
      onFail(t('wrongAnswer'));
      return;
    }

    const next = stage + 1;
    soundEngine.playTick(560 + next * 80);
    if (next >= TOTAL_STAGES) {
      soundEngine.playSuccessStep();
      onWin();
      return;
    }
    setStage(next);
    setQuestion(createQuestion(next));
    setTimeLeft(TIME_PER_Q);
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>
          {stage + 1} / {TOTAL_STAGES}
        </span>
        <span className="font-mono font-bold text-zinc-900">
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="mt-4 w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-7 text-center">
        <p className="font-mono text-3xl font-black tracking-tight text-zinc-900">
          {question.prompt}
        </p>
        <p className="mt-2 text-[11px] text-zinc-400">{t('shuffleWarn')}</p>
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
        {question.choices.map((num, idx) => (
          <button
            key={`${stage}-${idx}-${num}`}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleAnswer(num);
            }}
            className="min-h-[50px] rounded-xl border-2 border-zinc-900 bg-white font-mono text-lg font-extrabold text-zinc-900 transition hover:bg-zinc-900 hover:text-white active:scale-95"
          >
            {num}
          </button>
        ))}
      </div>
    </div>
  );
}
