'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

const CANVAS_W = 320;
const CANVAS_H = 350;
const DOT_RADIUS = 8;
// On touch screens, offset dot above fingertip so the finger never blocks the path ahead!
const TOUCH_Y_OFFSET = 32;

type MazeShape = 'zigzag' | 'wave' | 'spiral';

interface MazeConfig {
  shape: MazeShape;
  flipX: 1 | -1;
  gate1Phase: number;
  gate2Phase: number;
  gateSpeed: number;
}

function createMazeConfig(): MazeConfig {
  const shapes: MazeShape[] = ['zigzag', 'wave', 'spiral'];
  return {
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    flipX: Math.random() < 0.5 ? 1 : -1,
    gate1Phase: Math.random() * Math.PI * 2,
    gate2Phase: Math.random() * Math.PI * 2,
    gateSpeed: 1.15 + Math.random() * 0.4,
  };
}

function corridorCenterX(y: number, timeSec: number, cfg: MazeConfig): number {
  const progress = Math.max(0, Math.min(1, (CANVAS_H - 34 - y) / (CANVAS_H - 68)));
  let offset = 0;

  if (cfg.shape === 'zigzag') {
    const saw = Math.asin(Math.sin(progress * Math.PI * 2.2)) / (Math.PI / 2);
    offset = saw * 72 * cfg.flipX;
  } else if (cfg.shape === 'wave') {
    offset = Math.sin(progress * Math.PI * 2.5) * 70 * cfg.flipX;
  } else {
    offset =
      (Math.sin(progress * Math.PI * 2.0) * 62 +
        Math.cos(progress * Math.PI * 3.8) * 14) *
      cfg.flipX;
  }

  // Final 22%: gentle tense wobble left/right (fair on mobile)
  if (progress > 0.78) {
    const wobble = ((progress - 0.78) / 0.22) * Math.sin(timeSec * 3.1) * 12;
    return CANVAS_W / 2 + offset * 0.72 + wobble;
  }

  return CANVAS_W / 2 + offset;
}

/** Fair mobile-friendly corridor: starts wide (38px half-width) and narrows to 23px */
function corridorHalfWidth(y: number): number {
  const progress = Math.max(0, Math.min(1, (CANVAS_H - 34 - y) / (CANVAS_H - 68)));
  return 38 - progress * 15;
}

/** Smooth 0 (fully open) -> 1 (closed) oscillation with a generous open window */
function getGateBlockRatio(timeSec: number, phase: number, speed: number): number {
  const raw = (Math.sin(timeSec * speed + phase) + 1) / 2;
  // Bias slightly toward open so players get a clear fair window
  return Math.max(0, (raw - 0.18) / 0.82);
}

export function ShakyMazeGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.shakyMaze');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfgRef = useRef<MazeConfig>(createMazeConfig());
  const draggingRef = useRef(false);
  const isTouchRef = useRef(false);
  const fingerRef = useRef<{ x: number; y: number } | null>(null);
  const dotRef = useRef({
    x: corridorCenterX(CANVAS_H - 34, 0, cfgRef.current),
    y: CANVAS_H - 34,
  });
  const timeRef = useRef(0);
  const wonRef = useRef(false);
  const [status, setStatus] = useState<'idle' | 'playing'>('idle');

  const resetDot = useCallback(
    (triggerFail: boolean, reason?: string) => {
      draggingRef.current = false;
      fingerRef.current = null;
      setStatus('idle');
      if (triggerFail) {
        cfgRef.current = createMazeConfig();
      }
      dotRef.current = {
        x: corridorCenterX(CANVAS_H - 34, timeRef.current, cfgRef.current),
        y: CANVAS_H - 34,
      };
      if (triggerFail) {
        soundEngine.playFailBuzz();
        onFail(reason);
      }
    },
    [onFail]
  );

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    const GATE1_Y = 215;
    const GATE2_Y = 120;
    const GATE_H = 12;

    const render = (now: number) => {
      const timeSec = (now - startTs) / 1000;
      timeRef.current = timeSec;
      const cfg = cfgRef.current;
      const canvas = canvasRef.current;

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

          // Dark walls
          ctx.fillStyle = '#18181b';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

          // White corridor polygon
          const samples = 70;
          const leftPts: Array<[number, number]> = [];
          const rightPts: Array<[number, number]> = [];
          for (let i = 0; i <= samples; i++) {
            const y = 18 + ((CANVAS_H - 36) * i) / samples;
            const cx = corridorCenterX(y, timeSec, cfg);
            const hw = corridorHalfWidth(y);
            leftPts.push([cx - hw, y]);
            rightPts.push([cx + hw, y]);
          }

          ctx.beginPath();
          ctx.moveTo(leftPts[0][0], leftPts[0][1]);
          for (let i = 1; i < leftPts.length; i++) {
            ctx.lineTo(leftPts[i][0], leftPts[i][1]);
          }
          for (let i = rightPts.length - 1; i >= 0; i--) {
            ctx.lineTo(rightPts[i][0], rightPts[i][1]);
          }
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();

          // 2 Moving Red Gates (fair timing & open window)
          const gates = [
            { y: GATE1_Y, phase: cfg.gate1Phase },
            { y: GATE2_Y, phase: cfg.gate2Phase },
          ];
          for (const g of gates) {
            const cx = corridorCenterX(g.y, timeSec, cfg);
            const hw = corridorHalfWidth(g.y);
            const closedRatio = getGateBlockRatio(timeSec, g.phase, cfg.gateSpeed);
            const barLen = hw * 0.88 * closedRatio;

            ctx.fillStyle = '#dc2626';
            ctx.fillRect(cx - hw - 2, g.y - GATE_H / 2, barLen + 2, GATE_H);
            ctx.fillRect(cx + hw - barLen, g.y - GATE_H / 2, barLen + 2, GATE_H);

            if (draggingRef.current && !wonRef.current) {
              const { x, y } = dotRef.current;
              if (Math.abs(y - g.y) < GATE_H / 2 + DOT_RADIUS - 3) {
                const gapHalf = hw - barLen;
                if (Math.abs(x - cx) + DOT_RADIUS - 3 > gapHalf) {
                  resetDot(true, t('hitGate'));
                }
              }
            }
          }

          // Finish zone (top)
          const finishY = 30;
          const finishCx = corridorCenterX(finishY, timeSec, cfg);
          ctx.beginPath();
          ctx.arc(finishCx, finishY, 17, 0, Math.PI * 2);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('GOAL', finishCx, finishY);

          // Start pad (bottom)
          const startY = CANVAS_H - 34;
          const startCx = corridorCenterX(startY, timeSec, cfg);
          ctx.beginPath();
          ctx.arc(startCx, startY, 20, 0, Math.PI * 2);
          ctx.strokeStyle = '#d4d4d8';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Continuous wall collision check (with 3px fair forgiveness)
          if (draggingRef.current && !wonRef.current) {
            const { x, y } = dotRef.current;
            const cx = corridorCenterX(y, timeSec, cfg);
            const hw = corridorHalfWidth(y);
            if (
              Math.abs(x - cx) + DOT_RADIUS - 3.5 > hw ||
              y < 12 ||
              y > CANVAS_H - 12
            ) {
              resetDot(true, t('hitWall'));
            }
          }

          // Subtle tether line on touch devices showing finger-to-dot offset
          const dot = dotRef.current;
          if (draggingRef.current && isTouchRef.current && fingerRef.current) {
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(24,24,27,0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(fingerRef.current.x, fingerRef.current.y);
            ctx.lineTo(dot.x, dot.y);
            ctx.stroke();
            ctx.restore();
          }

          // Player dot
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
          ctx.fillStyle = '#09090b';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [resetDot, t]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * CANVAS_W) / rect.width,
      y: ((e.clientY - rect.top) * CANVAS_H) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = toCanvasCoords(e);
    if (!pt) return;
    // Generous 44px grab radius so mobile thumbs grab effortlessly
    if (Math.hypot(pt.x - dotRef.current.x, pt.y - dotRef.current.y) <= 44) {
      e.currentTarget.setPointerCapture(e.pointerId);
      isTouchRef.current = e.pointerType === 'touch';
      fingerRef.current = pt;
      draggingRef.current = true;
      setStatus('playing');
      soundEngine.playTick(520);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || wonRef.current) return;
    const pt = toCanvasCoords(e);
    if (!pt) return;
    fingerRef.current = pt;

    // On touch screens, float dot smoothly above fingertip so finger never covers it!
    const targetY = isTouchRef.current
      ? Math.max(16, Math.min(CANVAS_H - 16, pt.y - TOUCH_Y_OFFSET))
      : pt.y;
    dotRef.current = { x: pt.x, y: targetY };

    const finishCx = corridorCenterX(30, timeRef.current, cfgRef.current);
    if (Math.hypot(dotRef.current.x - finishCx, dotRef.current.y - 30) <= 22) {
      wonRef.current = true;
      draggingRef.current = false;
      fingerRef.current = null;
      soundEngine.playSuccessStep();
      onWin();
    }
  };

  const handlePointerUp = () => {
    if (!draggingRef.current || wonRef.current) return;
    resetDot(true, t('liftedFinger'));
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
          {status === 'playing' ? t('dragging') : t('dragStart')}
        </span>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border-2 border-zinc-900 shadow-sm">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-[350px] w-[320px] max-w-full cursor-pointer touch-none"
        />
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {t('wobbleHint')}
      </p>
    </div>
  );
}
