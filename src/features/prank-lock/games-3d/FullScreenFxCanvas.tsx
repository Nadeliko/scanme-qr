'use client';

import { useEffect, useRef } from 'react';

export interface ScreenFxState {
  type: 'celebrate' | 'explode';
  id: number;
}

/** Lightweight full-screen canvas overlay for confetti celebration & cartoon explosion flash. */
export function FullScreenFxCanvas({ fx }: { fx: ScreenFxState | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!fx) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const start = performance.now();
    const duration = fx.type === 'celebrate' ? 1250 : 650;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      rot: number;
      vrot: number;
    }

    const colors =
      fx.type === 'celebrate'
        ? ['#f97316', '#facc15', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6']
        : ['#ff5722', '#ff9800', '#fde047', '#ffffff'];

    const count = fx.type === 'celebrate' ? 85 : 36;
    const particles: Particle[] = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed =
        fx.type === 'celebrate'
          ? 4 + Math.random() * 11
          : 5 + Math.random() * 14;
      return {
        x: w * 0.5 + (Math.random() - 0.5) * 40,
        y: h * 0.48 + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (fx.type === 'celebrate' ? 5.5 : 1.5),
        size: fx.type === 'celebrate' ? 6 + Math.random() * 7 : 10 + Math.random() * 16,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28,
      };
    });

    let raf = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const t = Math.min(1, elapsed / duration);
      ctx.clearRect(0, 0, w, h);

      if (fx.type === 'explode' && t < 0.45) {
        const flashAlpha = (1 - t / 0.45) * 0.42;
        ctx.fillStyle = `rgba(255, 115, 29, ${flashAlpha})`;
        ctx.fillRect(0, 0, w, h);
      }

      if (fx.type === 'explode' && t > 0 && t < 0.7) {
        const ringR = Math.max(1, t * Math.max(w, h) * 0.65);
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.48, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 193, 7, ${(1 - t / 0.7) * 0.85})`;
        ctx.lineWidth = Math.max(1, 10 * (1 - t / 0.7));
        ctx.stroke();
      }

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += fx.type === 'celebrate' ? 0.28 : 0.14;
        p.vx *= 0.985;
        p.rot += p.vrot;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t * 0.95);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (fx.type === 'celebrate') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        } else {
          const radius = Math.max(0.5, p.size * (1 - t * 0.5));
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [fx]);

  if (!fx) return null;
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[120] h-full w-full"
    />
  );
}
