'use client';

import { useEffect, useRef, useState } from 'react';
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

interface MathGlyphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  glyph: string;
  color: string;
  birth: number;
  life: number;
}

interface MathRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  birth: number;
  life: number;
}

interface MathPopBanner {
  x: number;
  y: number;
  text: string;
  birth: number;
  life: number;
}

interface MathFxTrigger {
  id: number;
  kind: 'correct' | 'wrong' | 'win';
  x: number;
  y: number;
  answerText?: string;
}

/**
 * Unique Full-Screen Math Symbols & Equation FX Canvas (no reuse of confetti/explosion/starburst).
 * - Correct: bold emerald-gold dual shockwave + big floating "✓ = <ans>" pop + 22 math glyphs + subtle green screen flash.
 * - Wrong/Timeout: red ?, ✕, ≠ glyphs scatter with brief red error flash.
 * - Win: grand golden-emerald fountain of math glyphs + "100%" & expanding success rings!
 */
function MathSymbolsFxCanvas({ fx }: { fx: MathFxTrigger | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glyphsRef = useRef<MathGlyphParticle[]>([]);
  const ringsRef = useRef<MathRing[]>([]);
  const bannersRef = useRef<MathPopBanner[]>([]);
  const flashRef = useRef<{ color: string; until: number; duration: number }>({
    color: '#ef4444',
    until: 0,
    duration: 280,
  });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!fx) return;
    const now = performance.now();
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (fx.kind === 'correct') {
      flashRef.current = { color: '#10b981', until: now + 260, duration: 260 };
      const symbols = ['✓', '+', '×', '=', fx.answerText ?? '+1', '★'];
      const colors = ['#10b981', '#059669', '#f59e0b', '#34d399', '#f97316'];

      // Big bold floating "✓ = <answer>" badge rising from tap point
      bannersRef.current.push({
        x: fx.x,
        y: fx.y - 16,
        text: fx.answerText ? `✓ = ${fx.answerText}` : '✓',
        birth: now,
        life: 620,
      });

      // Dual bold emerald-gold expanding shockwave rings
      ringsRef.current.push(
        {
          x: fx.x,
          y: fx.y,
          maxR: 185,
          color: '#10b981',
          birth: now,
          life: 440,
        },
        {
          x: fx.x,
          y: fx.y,
          maxR: 265,
          color: '#f59e0b',
          birth: now + 65,
          life: 520,
        }
      );

      // 22 energetic flying math glyphs!
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = 3.8 + Math.random() * 6.8;
        glyphsRef.current.push({
          x: fx.x,
          y: fx.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.8,
          rot: (Math.random() - 0.5) * 0.5,
          vRot: (Math.random() - 0.5) * 0.14,
          size: 22 + Math.random() * 18,
          glyph: symbols[i % symbols.length],
          color: colors[i % colors.length],
          birth: now,
          life: 640 + Math.random() * 200,
        });
      }
    } else if (fx.kind === 'wrong') {
      flashRef.current = { color: '#ef4444', until: now + 280, duration: 280 };
      const symbols = ['✕', '?', '≠', '!'];
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = 3.0 + Math.random() * 5.2;
        glyphsRef.current.push({
          x: fx.x,
          y: fx.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          rot: (Math.random() - 0.5) * 0.6,
          vRot: (Math.random() - 0.5) * 0.18,
          size: 20 + Math.random() * 14,
          glyph: symbols[i % symbols.length],
          color: i % 2 === 0 ? '#ef4444' : '#18181b',
          birth: now,
          life: 520 + Math.random() * 160,
        });
      }
    } else if (fx.kind === 'win') {
      const cx = w / 2;
      const cy = h / 2;
      const symbols = ['100%', '✓', '+', '×', '=', '∑', 'π'];
      const colors = ['#10b981', '#f59e0b', '#f97316', '#0ea5e9', '#18181b'];

      [0, 120].forEach((delay, idx) => {
        ringsRef.current.push({
          x: cx,
          y: cy,
          maxR: Math.hypot(w, h) * 0.52,
          color: idx === 0 ? '#10b981' : '#f59e0b',
          birth: now + delay,
          life: 780,
        });
      });

      for (let i = 0; i < 34; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const speed = 4.5 + Math.random() * 8.5;
        glyphsRef.current.push({
          x: cx + (Math.random() - 0.5) * 80,
          y: cy + 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          rot: (Math.random() - 0.5) * 0.6,
          vRot: (Math.random() - 0.5) * 0.14,
          size: 20 + Math.random() * 18,
          glyph: symbols[i % symbols.length],
          color: colors[i % colors.length],
          birth: now + (i % 5) * 35,
          life: 860 + Math.random() * 240,
        });
      }
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const tick = (ts: number) => {
      ctx.clearRect(0, 0, w, h);

      // Brief border vignette flash on wrong/timeout
      if (ts < flashRef.current.until) {
        const u = (flashRef.current.until - ts) / flashRef.current.duration;
        ctx.save();
        ctx.fillStyle = flashRef.current.color;
        ctx.globalAlpha = u * 0.16;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Expanding rings with soft tinted inner flash
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const rp = ringsRef.current[i];
        const age = ts - rp.birth;
        if (age < 0) continue;
        const u = age / rp.life;
        if (u >= 1) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - u, 3);
        const r = Math.max(1, 18 + ease * rp.maxR);
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.18;
        ctx.fillStyle = rp.color;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = (1 - u) * 0.92;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = Math.max(2, 10 * (1 - u * 0.55));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Big floating "✓ = <ans>" confirmation pill
      for (let i = bannersRef.current.length - 1; i >= 0; i--) {
        const b = bannersRef.current[i];
        const age = ts - b.birth;
        if (age < 0) continue;
        const u = age / b.life;
        if (u >= 1) {
          bannersRef.current.splice(i, 1);
          continue;
        }
        const pop = u < 0.18 ? 0.55 + (u / 0.18) * 0.6 : 1.15 - (u - 0.18) * 0.15;
        const riseY = b.y - Math.pow(u, 0.7) * 74;
        const alpha = u < 0.65 ? 1 : Math.max(0, (1 - u) / 0.35);
        ctx.save();
        ctx.translate(b.x, riseY);
        ctx.scale(pop, pop);
        ctx.globalAlpha = alpha;
        ctx.font = '900 32px ui-monospace, SFMono-Regular, Inter, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(b.text, 0, 0);
        ctx.fillStyle = '#059669';
        ctx.fillText(b.text, 0, 0);
        ctx.restore();
      }

      // Flying math symbols
      for (let i = glyphsRef.current.length - 1; i >= 0; i--) {
        const g = glyphsRef.current[i];
        const age = ts - g.birth;
        if (age < 0) continue;
        const u = age / g.life;
        if (u >= 1) {
          glyphsRef.current.splice(i, 1);
          continue;
        }
        g.x += g.vx;
        g.y += g.vy;
        g.vy += 0.14; // gentle gravity
        g.vx *= 0.96;
        g.rot += g.vRot;

        const scale = u < 0.15 ? 0.5 + (u / 0.15) * 0.6 : Math.max(0.2, 1.1 - u * 0.5);
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rot);
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(u, 1.6));
        ctx.fillStyle = g.color;
        ctx.font = `900 ${Math.round(g.size * scale)}px ui-monospace, SFMono-Regular, Inter, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.glyph, 0, 0);
        ctx.restore();
      }

      if (
        glyphsRef.current.length > 0 ||
        ringsRef.current.length > 0 ||
        bannersRef.current.length > 0 ||
        ts < flashRef.current.until
      ) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }, [fx]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[120] h-full w-full"
    />
  );
}

/**
 * Reverse Math — Enhanced 2D Clean Edition with Live Timer Bar, Shuffle Pulse & Floating Math Glyph FX.
 */
export function ReverseMath3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.reverseMath');
  const [stage, setStage] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() => createQuestion(0));
  const [timeLeft, setTimeLeft] = useState(TIME_PER_Q);
  const [shuffledPulse, setShuffledPulse] = useState(false);
  const [cardFlash, setCardFlash] = useState<'none' | 'good' | 'bad'>('none');
  const [fx, setFx] = useState<MathFxTrigger | null>(null);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);

  const celebratingRef = useRef(false);
  const winTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    celebratingRef.current = isCelebratingWin;
  }, [isCelebratingWin]);

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerCardFlash = (kind: 'good' | 'bad') => {
    setCardFlash(kind);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setCardFlash('none'), 300);
  };

  useEffect(() => {
    if (isCelebratingWin) return;
    const start = performance.now();
    let shuffledOnce = false;

    const id = window.setInterval(() => {
      if (celebratingRef.current) return;
      const left = Math.max(0, TIME_PER_Q - (performance.now() - start) / 1000);
      setTimeLeft(left);

      // Troll twist: shuffle answer positions at 2.2s left with visual pulse!
      if (left <= 2.2 && !shuffledOnce) {
        shuffledOnce = true;
        soundEngine.playTick(740);
        setShuffledPulse(true);
        window.setTimeout(() => setShuffledPulse(false), 320);
        setQuestion((prev) => ({
          ...prev,
          choices: [...prev.choices].sort(() => Math.random() - 0.5),
        }));
      }

      if (left <= 0) {
        window.clearInterval(id);
        soundEngine.playFailBuzz();
        triggerCardFlash('bad');
        setFx({
          id: performance.now(),
          kind: 'wrong',
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
        setStage(0);
        setQuestion(createQuestion(0));
        setTimeLeft(TIME_PER_Q);
        onFail(t('timeout'));
      }
    }, 60);

    return () => window.clearInterval(id);
  }, [stage, isCelebratingWin, onFail, t]);

  const handleAnswer = (
    val: number,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (isCelebratingWin) return;
    const now = performance.now();

    if (val !== question.answer) {
      soundEngine.playFailBuzz();
      triggerCardFlash('bad');
      setFx({ id: now, kind: 'wrong', x: e.clientX, y: e.clientY });
      setStage(0);
      setQuestion(createQuestion(0));
      setTimeLeft(TIME_PER_Q);
      onFail(t('wrongAnswer'));
      return;
    }

    const next = stage + 1;
    soundEngine.playTick(560 + next * 80);
    triggerCardFlash('good');

    if (next >= TOTAL_STAGES) {
      setIsCelebratingWin(true);
      setFx({
        id: now,
        kind: 'win',
        x: e.clientX,
        y: e.clientY,
        answerText: String(val),
      });
      soundEngine.playSuccessStep();
      winTimerRef.current = window.setTimeout(() => {
        onWin();
      }, 950);
      return;
    }

    setFx({
      id: now,
      kind: 'correct',
      x: e.clientX,
      y: e.clientY,
      answerText: String(val),
    });
    setStage(next);
    setQuestion(createQuestion(next));
    setTimeLeft(TIME_PER_Q);
  };

  const timePct = Math.max(0, Math.min(100, (timeLeft / TIME_PER_Q) * 100));
  const timerColorClass =
    timeLeft <= 1.2
      ? 'bg-red-500'
      : timeLeft <= 2.2
        ? 'bg-orange-500'
        : 'bg-emerald-500';

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <MathSymbolsFxCanvas fx={fx} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>
          {Math.min(stage + 1, TOTAL_STAGES)} / {TOTAL_STAGES}
        </span>
        <span
          className={`font-mono font-bold tabular-nums transition-colors ${
            timeLeft <= 1.2 ? 'text-red-600' : 'text-zinc-900'
          }`}
        >
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      {/* Live Countdown Bar + Clean 2D Equation Card */}
      <div
        className={`relative mt-3 w-full overflow-hidden rounded-2xl border bg-zinc-50 pb-6 pt-7 text-center transition-all duration-150 ${
          cardFlash === 'good'
            ? 'scale-[1.02] border-emerald-400 bg-emerald-50/70 shadow-md shadow-emerald-500/15'
            : cardFlash === 'bad'
              ? 'translate-x-1 border-red-400 bg-red-50/70'
              : shuffledPulse
                ? 'border-orange-400 bg-orange-50/60'
                : 'border-zinc-200'
        }`}
      >
        <div className="absolute inset-x-0 top-0 h-1.5 bg-zinc-200/80">
          <div
            className={`h-full transition-[width,background-color] duration-75 ${timerColorClass}`}
            style={{ width: `${timePct}%` }}
          />
        </div>

        <p className="font-mono text-3xl font-black tracking-tight text-zinc-900">
          {question.prompt}
        </p>
        <p
          className={`mt-2 text-[11px] font-medium transition-colors ${
            shuffledPulse ? 'text-orange-600' : 'text-zinc-400'
          }`}
        >
          {t('shuffleWarn')}
        </p>
      </div>

      <div
        className={`mt-4 grid w-full grid-cols-2 gap-2.5 transition-transform duration-150 ${
          shuffledPulse ? 'scale-[0.97]' : 'scale-100'
        }`}
      >
        {question.choices.map((num, idx) => (
          <button
            key={`${stage}-${idx}-${num}`}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleAnswer(num, e);
            }}
            className={`min-h-[50px] rounded-xl border-2 bg-white font-mono text-lg font-extrabold text-zinc-900 transition hover:bg-zinc-900 hover:text-white active:scale-95 ${
              shuffledPulse
                ? 'border-orange-500 shadow-sm shadow-orange-500/20'
                : 'border-zinc-900'
            }`}
          >
            {num}
          </button>
        ))}
      </div>
    </div>
  );
}
