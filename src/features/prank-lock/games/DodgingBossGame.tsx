'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

interface BossButtonItem {
  id: string;
  label: string;
  isReal: boolean;
  x: number;
  y: number;
  variant?: 'dark' | 'light';
}

const DISPLAY_GOAL = 5;
const TRUE_GOAL = 6; // Fake-out 5/5 -> Bonus 6/5!

const DECOYS_TH = [
  'รับลิงกฺ์',
  'ลับริงก์',
  'รับลิ่งก์',
  'รับลิงค์',
  'รับลิ๊งก์',
  'ร้บลิงก์',
  'รับสิงก์',
  'รับลิงก',
  'ลับลิงก์',
  'รับลิ้งค์',
  'รับลีงก์',
  'รับลึงก์',
];

const DECOYS_EN = [
  'UnIock',
  'Unl0ck',
  'Unlcok',
  'UnI0ck',
  'Unlok',
  'Umlock',
  'Un1ock',
  'Unloek',
  'UnlocK',
  'UnI0k',
  'Vnlock',
  'Unllock',
];

function randomSafePositions(count: number): Array<{ x: number; y: number }> {
  const placed: Array<{ x: number; y: number }> = [];
  let attempts = 0;
  while (placed.length < count && attempts < 260) {
    attempts++;
    const x = 15 + Math.random() * 70;
    const y = 15 + Math.random() * 70;
    const tooClose = placed.some((p) => Math.hypot(p.x - x, p.y - y) < 22);
    if (!tooClose) placed.push({ x, y });
  }
  while (placed.length < count) {
    placed.push({
      x: 16 + ((placed.length * 27) % 68),
      y: 16 + ((placed.length * 33) % 68),
    });
  }
  return placed;
}

export function DodgingBossGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.dodgingBoss');
  const locale = useLocale();
  const isThai = locale === 'th';
  const realLabel = isThai ? 'รับลิงก์' : 'Unlock';
  const decoyPool = isThai ? DECOYS_TH : DECOYS_EN;

  const [hits, setHits] = useState(0);
  const [blackout, setBlackout] = useState(false);
  const [bonusFakeBanner, setBonusFakeBanner] = useState(false);
  const [buttons, setButtons] = useState<BossButtonItem[]>([
    { id: 'real', label: realLabel, isReal: true, x: 50, y: 50, variant: 'dark' },
  ]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const patrolRafRef = useRef<number | null>(null);
  const patrolAngleRef = useRef(Math.random() * Math.PI * 2);

  const spawnRound = useCallback(
    (nextHits: number) => {
      if (nextHits === 2) {
        // Hit 3 (Blackout Flash): 6-7 decoys + real
        const decoyCount = 6 + Math.floor(Math.random() * 2);
        const shuffled = [...decoyPool]
          .sort(() => Math.random() - 0.5)
          .slice(0, decoyCount);
        const positions = randomSafePositions(decoyCount + 1);
        setButtons([
          {
            id: 'real',
            label: realLabel,
            isReal: true,
            x: positions[0].x,
            y: positions[0].y,
            variant: 'dark',
          },
          ...shuffled.map((text, idx) => ({
            id: `decoy-${idx}`,
            label: text,
            isReal: false,
            x: positions[idx + 1].x,
            y: positions[idx + 1].y,
            variant: idx % 3 === 0 ? ('light' as const) : ('dark' as const),
          })),
        ]);
        return;
      }

      if (nextHits === 3) {
        // Hit 4 (Shapeshifter): 6 buttons that morph labels every 1.25s!
        const positions = randomSafePositions(6);
        const realIdx = Math.floor(Math.random() * 6);
        const decoys = [...decoyPool].sort(() => Math.random() - 0.5);
        setButtons(
          positions.map((pos, idx) => ({
            id: `morph-${idx}`,
            label: idx === realIdx ? realLabel : decoys[idx],
            isReal: idx === realIdx,
            x: pos.x,
            y: pos.y,
            variant: 'dark',
          }))
        );
        return;
      }

      // Single moving / magnetic button
      const [pos] = randomSafePositions(1);
      setButtons([
        {
          id: 'real',
          label: realLabel,
          isReal: true,
          x: pos.x,
          y: pos.y,
          variant: 'dark',
        },
      ]);
    },
    [realLabel, decoyPool]
  );

  // Hit 3 (hits === 2): Blackout Flash + scramble every 2.2s
  useEffect(() => {
    if (hits !== 2) return;
    const id = window.setInterval(() => {
      setBlackout(true);
      soundEngine.playTick(240);
      window.setTimeout(() => {
        setButtons((prev) => {
          const positions = randomSafePositions(prev.length);
          return prev.map((b, i) => ({
            ...b,
            x: positions[i].x,
            y: positions[i].y,
          }));
        });
        setBlackout(false);
      }, 380);
    }, 2200);
    return () => window.clearInterval(id);
  }, [hits]);

  // Hit 4 (hits === 3): Shapeshifter — morphs which button is real every 1.25s!
  useEffect(() => {
    if (hits !== 3) return;
    const id = window.setInterval(() => {
      setButtons((prev) => {
        const realIdx = Math.floor(Math.random() * prev.length);
        const decoys = [...decoyPool].sort(() => Math.random() - 0.5);
        return prev.map((b, i) => ({
          ...b,
          label: i === realIdx ? realLabel : decoys[i],
          isReal: i === realIdx,
        }));
      });
      soundEngine.playTick(560);
    }, 1250);
    return () => window.clearInterval(id);
  }, [hits, decoyPool, realLabel]);

  // Hit 5 (hits === 4) & Bonus 6/5 (hits === 5): fast patrolling tiny orb!
  useEffect(() => {
    if (hits !== 4 && hits !== 5) return;
    const startTs = performance.now();
    const speed = hits === 5 ? 1.65 : 1.25;
    const baseAngle = patrolAngleRef.current;

    const tick = (now: number) => {
      const dt = (now - startTs) / 1000;
      const nx = 50 + Math.sin(dt * speed * 1.45 + baseAngle) * 34;
      const ny = 50 + Math.cos(dt * speed * 1.15 + baseAngle) * 32;
      setButtons((prev) =>
        prev.map((b) => (b.isReal ? { ...b, x: nx, y: ny } : b))
      );
      patrolRafRef.current = requestAnimationFrame(tick);
    };
    patrolRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (patrolRafRef.current !== null) cancelAnimationFrame(patrolRafRef.current);
    };
  }, [hits]);

  // Hits 1-2 (hits === 0 or 1): Magnetic Repel! Cursor/finger pushes button until cornered!
  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hits > 1 || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;

    setButtons((prev) =>
      prev.map((b) => {
        if (!b.isReal) return b;
        const dx = b.x - px;
        const dy = b.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 24 && dist > 0.1) {
          const push = hits === 1 ? 6.5 : 4.5;
          const nx = Math.max(12, Math.min(88, b.x + (dx / dist) * push));
          const ny = Math.max(12, Math.min(88, b.y + (dy / dist) * push));
          return { ...b, x: nx, y: ny };
        }
        return b;
      })
    );
  };

  const handlePressButton = (item: BossButtonItem) => {
    if (!item.isReal) {
      soundEngine.playFailBuzz();
      setHits(0);
      setBlackout(false);
      setBonusFakeBanner(false);
      setButtons([
        { id: 'real', label: realLabel, isReal: true, x: 50, y: 50, variant: 'dark' },
      ]);
      onFail(t('decoyHit', { label: item.label }));
      return;
    }

    const nextHits = hits + 1;
    soundEngine.playTick(520 + nextHits * 90);

    // Fake-out at 5/5 -> spawns Bonus 6/5 tiny orb!
    if (nextHits === DISPLAY_GOAL) {
      soundEngine.playFakeDing();
      setHits(nextHits);
      setBonusFakeBanner(true);
      spawnRound(nextHits);
      return;
    }

    if (nextHits >= TRUE_GOAL) {
      soundEngine.playSuccessStep();
      onWin();
      return;
    }

    setHits(nextHits);
    spawnRound(nextHits);
  };

  const isTiny = hits >= 4;

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {hits} / {DISPLAY_GOAL}
        </span>
      </div>

      {/* Arena */}
      <div
        ref={arenaRef}
        onPointerMove={handleArenaPointerMove}
        className={`relative mt-4 h-72 w-full overflow-hidden rounded-2xl border border-zinc-200 transition-colors duration-150 ${
          blackout ? 'bg-zinc-950' : 'bg-zinc-50'
        }`}
      >
        {bonusFakeBanner && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-20 animate-bounce rounded-xl bg-zinc-900 px-3 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
            {t('bonus6of5')}
          </div>
        )}

        {!blackout &&
          buttons.map((btn) => (
            <button
              key={`${hits}-${btn.id}`}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handlePressButton(btn);
              }}
              className={`absolute whitespace-nowrap font-bold shadow-sm active:scale-95 ${
                isTiny && btn.isReal
                  ? 'flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-[10px] text-white'
                  : btn.variant === 'light'
                    ? 'rounded-xl border-2 border-zinc-900 bg-white px-3 py-1.5 text-xs text-zinc-900 transition-all duration-150'
                    : 'rounded-xl border border-zinc-900 bg-zinc-900 px-3 py-1.5 text-xs text-white transition-all duration-150'
              }`}
              style={{
                left: `${btn.x}%`,
                top: `${btn.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {isTiny && btn.isReal ? (hits === 5 ? '+1' : 'OK') : btn.label}
            </button>
          ))}
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {hits <= 1
          ? t('magneticHint')
          : hits === 2
            ? t('blackoutHint')
            : hits === 3
              ? t('morphHint')
              : hits === 4
                ? t('tinyHint')
                : t('bonus6of5Hint')}
      </p>
    </div>
  );
}
