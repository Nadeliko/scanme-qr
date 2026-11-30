'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

const CANVAS_W = 320;
const CANVAS_H = 350;
const DOT_RADIUS = 9;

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
    gateSpeed: 1.65 + Math.random() * 0.65,
  };
}

function corridorCenterX(y: number, timeSec: number, cfg: MazeConfig): number {
  const progress = Math.max(0, Math.min(1, (CANVAS_H - 34 - y) / (CANVAS_H - 68)));
  let offset = 0;

  if (cfg.shape === 'zigzag') {
    // Sharp triangle-like zigzag turns
    const saw = Math.asin(Math.sin(progress * Math.PI * 2.6)) / (Math.PI / 2);
    offset = saw * 92 * cfg.flipX;
  } else if (cfg.shape === 'wave') {
    // Tighter multi-crest S-wave
    offset = Math.sin(progress * Math.PI * 3.1) * 86 * cfg.flipX;
  } else {
    // Deep sweeping spiral-S
    offset =
      (Math.sin(progress * Math.PI * 2.2) * 76 +
        Math.cos(progress * Math.PI * 4.4) * 22) *
      cfg.flipX;
  }

  // Final 22%: corridor subtly wobbles left/right
  if (progress > 0.78) {
    const wobble = ((progress - 0.78) / 0.22) * Math.sin(timeSec * 4.6) * 20;
    return CANVAS_W / 2 + offset * 0.75 + wobble;
  }

  return CANVAS_W / 2 + offset;
}

/** Corridor starts comfortable (30px half-width) and narrows sharply to 15.5px */
function corridorHalfWidth(y: number): number {
  const progress = Math.max(0, Math.min(1, (CANVAS_H - 34 - y) / (CANVAS_H - 68)));
  return 30 - progress * 14.5;
}

/** Returns whether a moving gate at gateY is blocking the corridor */
function getGateBlockRatio(timeSec: number, phase: number, speed: number): number {
  // Smooth 0 (open) -> 1 (closed) oscillation
  return (Math.sin(timeSec * speed + phase) + 1) / 2;
}

export function ShakyMazeGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.shakyMaze');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfgRef = useRef<MazeConfig>(createMazeConfig());
  const draggingRef = useRef(false);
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
    const GATE1_Y = 210;
    const GATE2_Y = 115;
    const GATE_H = 14;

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

          // Draw 2 Moving Crush Gates (slide in from left/right walls)
          const gates = [
            { y: GATE1_Y, phase: cfg.gate1Phase },
            { y: GATE2_Y, phase: cfg.gate2Phase },
          ];
          for (const g of gates) {
            const cx = corridorCenterX(g.y, timeSec, cfg);
            const hw = corridorHalfWidth(g.y);
            const closedRatio = getGateBlockRatio(timeSec, g.phase, cfg.gateSpeed);
            const barLen = hw * 0.92 * closedRatio;

            ctx.fillStyle = '#dc2626';
            // Left piston
            ctx.fillRect(cx - hw - 2, g.y - GATE_H / 2, barLen + 2, GATE_H);
            // Right piston
            ctx.fillRect(cx + hw - barLen, g.y - GATE_H / 2, barLen + 2, GATE_H);

            // Check gate collision if player is dragging
            if (draggingRef.current && !wonRef.current) {
              const { x, y } = dotRef.current;
              if (Math.abs(y - g.y) < GATE_H / 2 + DOT_RADIUS - 2) {
                const gapHalf = hw - barLen;
                if (Math.abs(x - cx) + DOT_RADIUS - 2 > gapHalf) {
                  resetDot(true, t('hitGate'));
                }
              }
            }
          }

          // Finish zone (top)
          const finishY = 30;
          const finishCx = corridorCenterX(finishY, timeSec, cfg);
          ctx.beginPath();
          ctx.arc(finishCx, finishY, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 8.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('GOAL', finishCx, finishY);

          // Start ring (bottom)
          const startY = CANVAS_H - 34;
          const startCx = corridorCenterX(startY, timeSec, cfg);
          ctx.beginPath();
          ctx.arc(startCx, startY, 17, 0, Math.PI * 2);
          ctx.strokeStyle = '#d4d4d8';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Continuous wall collision check
          if (draggingRef.current && !wonRef.current) {
            const { x, y } = dotRef.current;
            const cx = corridorCenterX(y, timeSec, cfg);
            const hw = corridorHalfWidth(y);
            if (
              Math.abs(x - cx) + DOT_RADIUS - 2.5 > hw ||
              y < 14 ||
              y > CANVAS_H - 14
            ) {
              resetDot(true, t('hitWall'));
            }
          }

          // Player dot
          const dot = dotRef.current;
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
    if (Math.hypot(pt.x - dotRef.current.x, pt.y - dotRef.current.y) <= 32) {
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setStatus('playing');
      soundEngine.playTick(520);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || wonRef.current) return;
    const pt = toCanvasCoords(e);
    if (!pt) return;
    dotRef.current = pt;

    const finishCx = corridorCenterX(30, timeRef.current, cfgRef.current);
    if (Math.hypot(pt.x - finishCx, pt.y - 30) <= 18) {
      wonRef.current = true;
      draggingRef.current = false;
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
