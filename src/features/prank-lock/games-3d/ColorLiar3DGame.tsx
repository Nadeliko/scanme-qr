'use client';

import { useEffect, useRef, useState } from 'react';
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
  mode: 'ink' | 'word';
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

interface RippleWave {
  x: number;
  y: number;
  maxR: number;
  color: string;
  birth: number;
  life: number;
  lineWidth: number;
}

interface ColorStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  birth: number;
  life: number;
}

interface GlitchDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  birth: number;
  life: number;
}

interface SplashRequest {
  id: number;
  kind: 'correct' | 'glitch' | 'finale';
  x: number;
  y: number;
  color: string;
}

/**
 * Full-screen Color Starburst & RGB Chromatic Glitch Canvas (unique to Color Liar).
 * - Correct pick: vivid expanding color ripple + 4-point sparkle stars in the exact answer color.
 * - Wrong pick: RGB chromatic scanline glitch + glitch pixels.
 * - Win finale: 4-color starlight bloom + concentric color rings from center.
 */
function PaintSplashFxCanvas({ splash }: { splash: SplashRequest | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<RippleWave[]>([]);
  const starsRef = useRef<ColorStar[]>([]);
  const dotsRef = useRef<GlitchDot[]>([]);
  const glitchUntilRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!splash) return;
    const now = performance.now();
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (splash.kind === 'correct') {
      ripplesRef.current.push(
        {
          x: splash.x,
          y: splash.y,
          maxR: 165,
          color: splash.color,
          birth: now,
          life: 440,
          lineWidth: 9,
        },
        {
          x: splash.x,
          y: splash.y,
          maxR: 235,
          color: splash.color,
          birth: now + 60,
          life: 520,
          lineWidth: 4,
        }
      );
      // 12 vivid 4-point sparkle stars in the exact correct color
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = 3.2 + Math.random() * 5.2;
        starsRef.current.push({
          x: splash.x,
          y: splash.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 9 + Math.random() * 11,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.24,
          color: splash.color,
          birth: now,
          life: 520 + Math.random() * 180,
        });
      }
    } else if (splash.kind === 'glitch') {
      glitchUntilRef.current = now + 380;
      for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 5.0;
        dotsRef.current.push({
          x: splash.x,
          y: splash.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 10,
          color: i % 2 === 0 ? '#18181b' : '#dc2626',
          birth: now,
          life: 420,
        });
      }
    } else if (splash.kind === 'finale') {
      const palette = [splash.color, '#dc2626', '#f59e0b', '#16a34a', '#2563eb'];
      const cx = w / 2;
      const cy = h / 2;
      const maxDiag = Math.hypot(w, h) * 0.58;

      palette.forEach((col, idx) => {
        ripplesRef.current.push({
          x: cx,
          y: cy,
          maxR: maxDiag,
          color: col,
          birth: now + idx * 80,
          life: 820,
          lineWidth: Math.max(5, 13 - idx * 2),
        });
      });

      // 36 crisp 4-point color stars blooming outward from center
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const speed = 4.2 + Math.random() * 7.8;
        starsRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 11 + Math.random() * 14,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.26,
          color: palette[i % palette.length],
          birth: now + (i % 4) * 40,
          life: 780 + Math.random() * 240,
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

    const drawFourPointStar = (r: number) => {
      const inner = r * 0.34;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : inner;
        const a = (i * Math.PI) / 4;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    };

    const tick = (ts: number) => {
      ctx.clearRect(0, 0, w, h);

      // 1) RGB Chromatic Glitch horizontal bands on wrong answer
      if (ts < glitchUntilRef.current) {
        const remain = (glitchUntilRef.current - ts) / 380;
        const glitchColors = [
          `rgba(220, 38, 38, ${0.22 * remain})`,
          `rgba(37, 99, 235, ${0.22 * remain})`,
          `rgba(22, 163, 74, ${0.18 * remain})`,
        ];
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = glitchColors[b % glitchColors.length];
          const bandY = Math.random() * h;
          const bandH = 6 + Math.random() * 24;
          ctx.fillRect(0, bandY, w, bandH);
        }
      }

      // 2) Bold Expanding Color Ripples + Tinted Core
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        const age = ts - rp.birth;
        if (age < 0) continue;
        const u = age / rp.life;
        if (u >= 1) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        const easeOut = 1 - Math.pow(1 - u, 3);
        const r = Math.max(1, 16 + easeOut * rp.maxR);
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.22;
        ctx.fillStyle = rp.color;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = (1 - u) * 0.94;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = Math.max(1.5, rp.lineWidth * (1 - u * 0.5));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3) Crisp 4-Point Sparkle Stars in the exact answer color
      for (let i = starsRef.current.length - 1; i >= 0; i--) {
        const st = starsRef.current[i];
        const age = ts - st.birth;
        if (age < 0) continue;
        const u = age / st.life;
        if (u >= 1) {
          starsRef.current.splice(i, 1);
          continue;
        }
        st.x += st.vx;
        st.y += st.vy;
        st.vx *= 0.93;
        st.vy *= 0.93;
        st.rot += st.vRot;

        const scale = u < 0.2 ? 0.4 + (u / 0.2) * 0.75 : Math.max(0.05, 1.15 * (1 - (u - 0.2) / 0.8));
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.rot);
        ctx.globalAlpha = Math.max(0, 1 - u * 0.95);
        ctx.fillStyle = st.color;
        drawFourPointStar(st.size * scale);
        ctx.restore();
      }

      // 4) Glitch pixels on wrong answer
      for (let i = dotsRef.current.length - 1; i >= 0; i--) {
        const d = dotsRef.current[i];
        const age = ts - d.birth;
        if (age < 0) continue;
        const u = age / d.life;
        if (u >= 1) {
          dotsRef.current.splice(i, 1);
          continue;
        }
        d.x += d.vx;
        d.y += d.vy;
        d.vx *= 0.92;
        d.vy *= 0.92;
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.85;
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x - d.size / 2, d.y - d.size / 2, d.size, d.size * 0.6);
        ctx.restore();
      }

      if (
        ripplesRef.current.length > 0 ||
        starsRef.current.length > 0 ||
        dotsRef.current.length > 0 ||
        ts < glitchUntilRef.current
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
  }, [splash]);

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
 * Color Liar — Enhanced 2D Clean Edition with Unique Paint Splash & RGB Chromatic Glitch FX.
 * Keeps the crisp, ultra-readable 2D layout while adding organic paint splats on every pick,
 * chromatic aberration glitch shake on wrong picks, and a 4-color paint splatter finale.
 */
export function ColorLiar3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.colorLiar');
  const locale = useLocale();
  const isThai = locale === 'th';

  const [score, setScore] = useState(0);
  const [round, setRound] = useState<LiarRound>(() => createRound());
  const [splash, setSplash] = useState<SplashRequest | null>(null);
  const [glitching, setGlitching] = useState(false);
  const [waveColor, setWaveColor] = useState<string | null>(null);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);
  const [floatPop, setFloatPop] = useState<{
    id: number;
    text: string;
    color: string;
  } | null>(null);

  const winTimerRef = useRef<number | null>(null);
  const fxTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      if (fxTimerRef.current !== null) window.clearTimeout(fxTimerRef.current);
    };
  }, []);

  const handlePick = (
    c: ColorDef,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (isCelebratingWin) return;
    const now = performance.now();
    const expected = round.mode === 'ink' ? round.ink.key : round.word.key;

    if (c.key !== expected) {
      soundEngine.playFailBuzz();
      setGlitching(true);
      setSplash({
        id: now,
        kind: 'glitch',
        x: e.clientX,
        y: e.clientY,
        color: '#dc2626',
      });
      if (fxTimerRef.current !== null) window.clearTimeout(fxTimerRef.current);
      fxTimerRef.current = window.setTimeout(() => setGlitching(false), 380);
      setScore(0);
      setRound(createRound());
      onFail(t('wrongPick'));
      return;
    }

    const next = score + 1;
    soundEngine.playTick(540 + next * 75);
    setWaveColor(c.hex);
    setFloatPop({ id: now, text: `+1`, color: c.hex });
    if (fxTimerRef.current !== null) window.clearTimeout(fxTimerRef.current);
    fxTimerRef.current = window.setTimeout(() => {
      setWaveColor(null);
      setFloatPop(null);
    }, 360);

    if (next >= TOTAL_ROUNDS) {
      setScore(next);
      setIsCelebratingWin(true);
      setSplash({
        id: now,
        kind: 'finale',
        x: e.clientX,
        y: e.clientY,
        color: c.hex,
      });
      soundEngine.playSuccessStep();
      winTimerRef.current = window.setTimeout(() => {
        onWin();
      }, 980);
      return;
    }

    setSplash({
      id: now,
      kind: 'correct',
      x: e.clientX,
      y: e.clientY,
      color: c.hex,
    });
    setScore(next);
    setRound(createRound());
  };

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <PaintSplashFxCanvas splash={splash} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {score} / {TOTAL_ROUNDS}
        </span>
      </div>

      {/* Clean 2D Prompt Card + Color Wave Sweep & RGB Glitch Split FX */}
      <div
        className={`relative mt-4 w-full overflow-hidden rounded-2xl border bg-zinc-50 px-4 py-6 text-center transition-all duration-150 ${
          glitching
            ? 'translate-x-1 border-red-400 bg-red-50/60'
            : 'border-zinc-200'
        }`}
        style={{
          borderColor: waveColor ?? undefined,
          backgroundColor: waveColor ? `${waveColor}18` : undefined,
          boxShadow: waveColor
            ? `0 0 0 4px ${waveColor}55, inset 0 0 36px ${waveColor}33`
            : undefined,
        }}
      >
        <span
          className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold transition-transform duration-150 ${
            round.mode === 'ink'
              ? 'bg-zinc-900 text-white'
              : 'border border-zinc-900 bg-white text-zinc-900'
          }`}
        >
          {round.mode === 'ink' ? t('pickInkPrompt') : t('pickWordPrompt')}
        </span>

        {/* Stroop Word with RGB Chromatic Aberration Split on Wrong Pick */}
        <p
          className="mt-4 text-4xl font-black tracking-wide transition-transform duration-150"
          style={{
            color: round.ink.hex,
            textShadow: glitching
              ? '-4px 0 #dc2626, 4px 0 #2563eb, 0 2px #16a34a'
              : undefined,
            transform: waveColor ? 'scale(1.06)' : 'scale(1)',
          }}
        >
          {isThai ? round.word.th : round.word.en}
        </p>

        {/* Floating +1 Paint Pop */}
        {floatPop && (
          <span
            key={floatPop.id}
            className="pointer-events-none absolute right-4 top-3 animate-bounce rounded-full px-2.5 py-0.5 font-mono text-xs font-black text-white shadow-sm"
            style={{ backgroundColor: floatPop.color }}
          >
            {floatPop.text}
          </span>
        )}
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
        {round.choices.map((c) => (
          <button
            key={c.key}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handlePick(c, e);
            }}
            className={`min-h-[48px] rounded-xl px-4 py-3 text-sm font-extrabold shadow-sm transition hover:brightness-105 active:scale-95 ${c.btnClass}`}
          >
            {isThai ? c.th : c.en}
          </button>
        ))}
      </div>
    </div>
  );
}
