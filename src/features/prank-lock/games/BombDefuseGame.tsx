'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Scissors } from 'lucide-react';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';

type WireColor = 'red' | 'blue' | 'green' | 'yellow';

interface WireItem {
  color: WireColor;
  labelEn: string;
  labelTh: string;
  barClass: string;
  hex: string;
}

const ALL_WIRES: WireItem[] = [
  { color: 'red', labelEn: 'RED', labelTh: 'สายแดง', barClass: 'bg-red-600', hex: '#dc2626' },
  { color: 'blue', labelEn: 'BLUE', labelTh: 'สายน้ำเงิน', barClass: 'bg-blue-600', hex: '#2563eb' },
  { color: 'green', labelEn: 'GREEN', labelTh: 'สายเขียว', barClass: 'bg-emerald-600', hex: '#059669' },
  { color: 'yellow', labelEn: 'YELLOW', labelTh: 'สายเหลือง', barClass: 'bg-amber-400', hex: '#d97706' },
];

interface BombRound {
  wires: WireItem[];
  safeIndex: number;
  clueEn: string;
  clueTh: string;
  inkHex: string;
}

function createEvilBombRound(): BombRound {
  const wires = [...ALL_WIRES].sort(() => Math.random() - 0.5);
  const safeIndex = Math.floor(Math.random() * 4);
  const safeWire = wires[safeIndex];
  const others = wires.filter((_, i) => i !== safeIndex);
  // Always use a WRONG wire's ink color to mess with the brain (no warning!)
  const lyingInk = others[Math.floor(Math.random() * others.length)].hex;
  const riddleType = Math.floor(Math.random() * 7);

  // Riddle 0: Negated If-Else Condition ("IF A is NOT to the right of B...")
  if (riddleType === 0) {
    const aIdx = Math.floor(Math.random() * 4);
    const bIdx = (aIdx + 1 + Math.floor(Math.random() * 3)) % 4;
    const wireA = wires[aIdx];
    const wireB = wires[bIdx];
    const aNotRightOfB = aIdx < bIdx;
    const decoyWire = others[0];
    const thenWire = aNotRightOfB ? safeWire : decoyWire;
    const elseWire = aNotRightOfB ? decoyWire : safeWire;
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `IF ${wireA.labelEn} is NOT to the right of ${wireB.labelEn}, cut ${thenWire.labelEn}; otherwise cut ${elseWire.labelEn}.`,
      clueTh: `ถ้า${wireA.labelTh}ไม่ได้อยู่ทางขวาของ${wireB.labelTh} ให้ตัด${thenWire.labelTh} แต่ถ้าไม่ใช่ให้ตัด${elseWire.labelTh}`,
    };
  }

  // Riddle 1: Mirror Position Reflection (0 <-> 3, 1 <-> 2)
  if (riddleType === 1) {
    const mirrorIdx = 3 - safeIndex;
    const mirrorWire = wires[mirrorIdx];
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `Find ${mirrorWire.labelEn}, then cut the wire in its exact MIRROR position across the center.`,
      clueTh: `หาตำแหน่งของ${mirrorWire.labelTh} แล้วตัดเส้นที่อยู่ตำแหน่งตรงข้ามแบบสะท้อนกระจก`,
    };
  }

  // Riddle 2: Reverse Count + 1-Step Shift
  if (riddleType === 2) {
    if (safeIndex < 3) {
      // Anchor is safeIndex + 1; safe is 1 step to its LEFT
      const anchorPosFromRight = 4 - (safeIndex + 1); // 1..3
      const ordEn = ['1st', '2nd', '3rd'][anchorPosFromRight - 1];
      return {
        wires,
        safeIndex,
        inkHex: lyingInk,
        clueEn: `Count to the ${ordEn} wire from the RIGHT, then cut the wire immediately to its LEFT.`,
        clueTh: `นับจากขวาไปซ้ายให้เจอเส้นที่ ${anchorPosFromRight} แล้วตัดเส้นที่อยู่ติดทางซ้ายของมัน`,
      };
    }
    // safeIndex === 3: anchor is 2 (2nd from right), cut 1 step RIGHT
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `Count to the 2nd wire from the RIGHT, then cut the wire immediately to its RIGHT.`,
      clueTh: `นับจากขวาไปซ้ายให้เจอเส้นที่ 2 แล้วตัดเส้นที่อยู่ติดทางขวาของมัน`,
    };
  }

  // Riddle 3: 2-Step Jump from Anchor Wire
  if (riddleType === 3) {
    if (safeIndex >= 2) {
      const anchor = wires[safeIndex - 2];
      return {
        wires,
        safeIndex,
        inkHex: lyingInk,
        clueEn: `Start at ${anchor.labelEn}, move 2 wires to the RIGHT, and cut that wire.`,
        clueTh: `เริ่มจาก${anchor.labelTh} ขยับไปทางขวา 2 เส้น แล้วตัดเส้นนั้น`,
      };
    }
    const anchor = wires[safeIndex + 2];
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `Start at ${anchor.labelEn}, move 2 wires to the LEFT, and cut that wire.`,
      clueTh: `เริ่มจาก${anchor.labelTh} ขยับไปทางซ้าย 2 เส้น แล้วตัดเส้นนั้น`,
    };
  }

  // Riddle 4: Triple Negation Brain-Melter (zero parenthetical hints!)
  if (riddleType === 4) {
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `It is NOT true that you should NOT cut ${safeWire.labelEn}.`,
      clueTh: `ไม่ใช่ว่าห้ามตัด${safeWire.labelTh} และอย่าได้ไม่ตัด${safeWire.labelTh}เด็ดขาด`,
    };
  }

  // Riddle 5: Inner / Edge Elimination
  if (riddleType === 5) {
    if (safeIndex === 1 || safeIndex === 2) {
      const otherInner = wires[safeIndex === 1 ? 2 : 1];
      return {
        wires,
        safeIndex,
        inkHex: lyingInk,
        clueEn: `Do NOT cut either outer edge wire, and do NOT cut ${otherInner.labelEn}.`,
        clueTh: `ห้ามตัดเส้นริมซ้าย ห้ามตัดเส้นริมขวา และห้ามตัด${otherInner.labelTh}`,
      };
    }
    const otherEdge = wires[safeIndex === 0 ? 3 : 0];
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `Do NOT cut the 2 middle wires, and do NOT cut ${otherEdge.labelEn}.`,
      clueTh: `ห้ามตัด 2 เส้นตรงกลาง และห้ามตัด${otherEdge.labelTh}`,
    };
  }

  // Riddle 6: Deceptive Triple Exclusion (lying ink color, no warning)
  const [b1, b2, b3] = others;
  return {
    wires,
    safeIndex,
    inkHex: b1.hex,
    clueEn: `${b1.labelEn} is a trap, ${b2.labelEn} will explode, and ${b3.labelEn} is fatal.`,
    clueTh: `${b1.labelTh}เป็นกับดัก ส่วน${b2.labelTh}กับ${b3.labelTh}ตัดแล้วระเบิดทันที`,
  };
}

const TOTAL_ROUNDS = 5;
const TIME_LIMIT = 10.0;

/**
 * Hardcore Bomb Defuse:
 * 5 consecutive bombs, 7.5s each, 7 evil riddle types, always lying ink colors, ZERO hints!
 */
export function BombDefuseGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.bombDefuse');
  const locale = useLocale();
  const isThai = locale === 'th';

  const [cleared, setCleared] = useState(0);
  const [round, setRound] = useState<BombRound>(() => createEvilBombRound());
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, TIME_LIMIT - (performance.now() - start) / 1000);
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        soundEngine.playFailBuzz();
        setCleared(0);
        setRound(createEvilBombRound());
        setTimeLeft(TIME_LIMIT);
        setAttempt((a) => a + 1);
        onFail(t('boomTimeout'));
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [attempt, cleared, onFail, t]);

  const handleCut = (idx: number) => {
    if (idx === round.safeIndex) {
      const next = cleared + 1;
      soundEngine.playTick(560 + next * 80);
      if (next >= TOTAL_ROUNDS) {
        soundEngine.playSuccessStep();
        onWin();
        return;
      }
      setCleared(next);
      setRound(createEvilBombRound());
      setTimeLeft(TIME_LIMIT);
      return;
    }

    soundEngine.playFailBuzz();
    setCleared(0);
    setRound(createEvilBombRound());
    setTimeLeft(TIME_LIMIT);
    setAttempt((a) => a + 1);
    onFail(t('wrongWire'));
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>
          {t('roundCounter', { current: cleared + 1, total: TOTAL_ROUNDS })}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold ${
            timeLeft <= 2.5
              ? 'bg-red-600 text-white animate-pulse'
              : 'bg-zinc-900 text-white'
          }`}
        >
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="mt-4 w-full rounded-2xl border-2 border-zinc-900 bg-zinc-50 p-4 text-center">
        <p
          className="text-xs font-black leading-relaxed sm:text-sm"
          style={{ color: round.inkHex }}
        >
          {isThai ? round.clueTh : round.clueEn}
        </p>
      </div>

      {/* 4 Wires */}
      <div className="mt-4 grid w-full grid-cols-4 gap-2.5">
        {round.wires.map((w, idx) => (
          <button
            key={`${attempt}-${cleared}-${w.color}`}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCut(idx);
            }}
            className="group flex flex-col items-center rounded-2xl border border-zinc-200 bg-white px-2 py-3 shadow-sm transition hover:border-zinc-900 active:scale-95"
          >
            <div className={`h-24 w-3.5 rounded-full shadow-inner ${w.barClass}`} />
            <Scissors className="mt-2 h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-900" />
            <span className="mt-1 text-[10px] font-bold text-zinc-700">
              {isThai ? w.labelTh : w.labelEn}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
