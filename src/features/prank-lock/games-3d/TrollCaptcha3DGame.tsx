'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ShieldCheck } from 'lucide-react';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import { addCartoonOutline, createToonGradient } from './toonHelpers';

type ChallengeType = 'speed' | 'grid' | 'countdown' | 'jigsaw' | 'dontpress';
type BotMood = 'idle' | 'happy' | 'troll' | 'angry' | 'win';

const ALL_CHALLENGES: ChallengeType[] = [
  'speed',
  'grid',
  'countdown',
  'jigsaw',
  'dontpress',
];

function pick3Challenges(): ChallengeType[] {
  return [...ALL_CHALLENGES].sort(() => Math.random() - 0.5).slice(0, 3);
}

/**
 * Cute 3D Cartoon Captcha Bot Header:
 * Compact 3D robot mascot that tracks pointer, reacts to every troll twist / pass / fail,
 * and keeps the total minigame height compact for mobile screens.
 */
function CaptchaBot3DStage({
  mood,
  moodNonce,
}: {
  mood: BotMood;
  moodNonce: number;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef<BotMood>(mood);
  const moodStartRef = useRef<number>(0);
  const lookTargetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    moodRef.current = mood;
    moodStartRef.current = performance.now();
  }, [mood, moodNonce]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      lookTargetRef.current = {
        x: THREE.MathUtils.clamp(nx, -1, 1),
        y: THREE.MathUtils.clamp(ny, -1, 1),
      };
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 88;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff7ed);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.25, 3.15);
    camera.lookAt(0, 0.12, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xfde6cd, 1.25));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(2.5, 4.0, 4.5);
    scene.add(keyLight);

    // Cute 3D Cartoon Captcha Robot Head & Shoulders
    const bot = new THREE.Group();

    const bodyMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      gradientMap: gradMap,
    });
    const orangeMat = new THREE.MeshToonMaterial({
      color: 0xff7a1a,
      gradientMap: gradMap,
    });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x18181b });

    // Rounded head cube
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.72, 0.72),
      bodyMat
    );
    head.position.y = 0.2;
    addCartoonOutline(head, 1.07);
    bot.add(head);

    // Dark face visor
    const visor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.44),
      screenMat
    );
    visor.position.set(0, 0.2, 0.368);
    bot.add(visor);

    // Cute glowing LED eyes (change color by mood)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), eyeMat);
    leftEye.position.set(-0.19, 0.23, 0.38);
    leftEye.scale.set(1, 1.15, 0.5);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), eyeMat);
    rightEye.position.set(0.19, 0.23, 0.38);
    rightEye.scale.set(1, 1.15, 0.5);
    bot.add(leftEye, rightEye);

    // Ear headphones (orange)
    [-0.52, 0.52].forEach((ex) => {
      const ear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.12, 18),
        orangeMat
      );
      ear.rotation.z = Math.PI / 2;
      ear.position.set(ex, 0.2, 0);
      addCartoonOutline(ear, 1.12);
      bot.add(ear);
    });

    // Antenna stem + glowing bulb
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12),
      new THREE.MeshBasicMaterial({ color: 0x2b1d14 })
    );
    stem.position.set(0, 0.66, 0);
    bot.add(stem);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), bulbMat);
    bulb.position.set(0, 0.8, 0);
    addCartoonOutline(bulb, 1.14);
    bot.add(bulb);

    // Little shoulders peek from bottom
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 0.32, 20),
      orangeMat
    );
    torso.position.set(0, -0.32, 0);
    addCartoonOutline(torso, 1.07);
    bot.add(torso);

    scene.add(bot);

    // Floating anger steam puffs
    const steamGroup = new THREE.Group();
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      transparent: true,
      opacity: 0.0,
    });
    const steamL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), steamMat);
    const steamR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), steamMat);
    steamGroup.add(steamL, steamR);
    scene.add(steamGroup);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 88;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const tSec = now * 0.001;
      const m = moodRef.current;
      const elapsed = now - moodStartRef.current;

      // Subtle floating idle bob
      let posY = Math.sin(tSec * 3.2) * 0.04;
      let rotY = lookTargetRef.current.x * 0.38;
      let rotX = lookTargetRef.current.y * 0.16;
      let rotZ = 0;

      // Blink every ~3.2s
      const blinkPhase = tSec % 3.2;
      let eyeScaleY = blinkPhase > 3.05 ? 0.14 : 1.15;

      if (m === 'angry' && elapsed < 1100) {
        eyeMat.color.setHex(0xef4444);
        bulbMat.color.setHex(0xef4444);
        rotY = Math.sin(elapsed * 0.04) * 0.45;
        rotZ = Math.sin(elapsed * 0.03) * 0.12;
        const u = Math.min(1, elapsed / 1100);
        steamMat.opacity = (1 - u) * 0.85;
        steamL.position.set(-0.68 - u * 0.45, 0.28 + u * 0.35, 0);
        steamR.position.set(0.68 + u * 0.45, 0.28 + u * 0.35, 0);
        steamL.scale.setScalar(0.7 + u * 0.9);
        steamR.scale.setScalar(0.7 + u * 0.9);
      } else if (m === 'happy' && elapsed < 900) {
        eyeMat.color.setHex(0x34d399);
        bulbMat.color.setHex(0x34d399);
        posY += Math.abs(Math.sin(elapsed * 0.016)) * 0.22;
        eyeScaleY = 0.65;
        steamMat.opacity = 0;
      } else if (m === 'troll' && elapsed < 900) {
        eyeMat.color.setHex(0xfbbf24);
        bulbMat.color.setHex(0xfbbf24);
        rotZ = Math.sin(elapsed * 0.025) * 0.22;
        steamMat.opacity = 0;
      } else if (m === 'win') {
        eyeMat.color.setHex(0x34d399);
        bulbMat.color.setHex(0xfacc15);
        posY += Math.abs(Math.sin(tSec * 10)) * 0.24;
        rotY = tSec * 5;
        steamMat.opacity = 0;
      } else {
        eyeMat.color.setHex(0x38bdf8);
        bulbMat.color.setHex(0xff7a1a);
        steamMat.opacity = 0;
      }

      bot.position.y = posY;
      bot.rotation.y += (rotY - bot.rotation.y) * 0.18;
      bot.rotation.x += (rotX - bot.rotation.x) * 0.18;
      bot.rotation.z += (rotZ - bot.rotation.z) * 0.2;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="mb-3 h-[84px] w-full overflow-hidden rounded-2xl border border-orange-200/80 bg-[#fff7ed] sm:h-[92px]">
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}

/**
 * Cute 3D Cartoon Troll Captcha (Parallel 3D Mode — preserves 2D untouched).
 * Features a live-reacting 3D Cartoon Captcha Bot on top + full-screen confetti/explosion FX
 * alongside all 5 original troll challenges.
 */
export function TrollCaptcha3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.trollCaptcha');
  const [started, setStarted] = useState(false);
  const [queue] = useState<ChallengeType[]>(() => pick3Challenges());
  const [stepIdx, setStepIdx] = useState(0);
  const [botMood, setBotMood] = useState<BotMood>('idle');
  const [moodNonce, setMoodNonce] = useState(0);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);

  const winTimerRef = useRef<number | null>(null);

  // Challenge 1: Speed Test (random 18..23 clicks in 3s, button flips side at click 10)
  const [speedGoal] = useState(() => 18 + Math.floor(Math.random() * 6));
  const [clicks, setClicks] = useState(0);
  const [speedLeftMs, setSpeedLeftMs] = useState(3000);
  const speedStartRef = useRef<number | null>(null);
  const speedRafRef = useRef<number | null>(null);

  // Challenge 2: White Grid (Skip hidden in 1 of 3 random spots)
  const [skipSpot] = useState<0 | 1 | 2>(
    () => Math.floor(Math.random() * 3) as 0 | 1 | 2
  );
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);

  // Challenge 3: Reverse Countdown (dodges once when first tapped!)
  const [countdownVal, setCountdownVal] = useState(5.0);
  const [reversing, setReversing] = useState(false);
  const [numDodged, setNumDodged] = useState(false);
  const [numOffset, setNumOffset] = useState(0);

  // Challenge 4: Fake Jigsaw (target slot shifts once when you get close!)
  const [jigsawVal, setJigsawVal] = useState(12);
  const [jigsawTarget, setJigsawTarget] = useState(
    () => 55 + Math.floor(Math.random() * 25)
  );
  const [jigsawShifted, setJigsawShifted] = useState(false);

  // Challenge 5: Don't Press the Button (random 3.5..4.5s)
  const [dontPressGoal] = useState(
    () => Math.round((3.5 + Math.random() * 1.0) * 10) / 10
  );
  const [dontPressLeft, setDontPressLeft] = useState(dontPressGoal);

  const triggerMood = (m: BotMood) => {
    setBotMood(m);
    setMoodNonce((n) => n + 1);
  };

  const triggerFail = (msg: string) => {
    triggerMood('angry');
    setScreenFx({ type: 'explode', id: performance.now() });
    onFail(msg);
  };

  const currentChallenge: ChallengeType | null = started
    ? queue[stepIdx] ?? null
    : null;

  const advanceStep = () => {
    if (isCelebratingWin) return;
    soundEngine.playSuccessStep();
    setScreenFx({ type: 'celebrate', id: performance.now() });
    if (stepIdx + 1 >= queue.length) {
      setIsCelebratingWin(true);
      triggerMood('win');
      winTimerRef.current = window.setTimeout(() => {
        onWin();
      }, 1100);
      return;
    }
    triggerMood('happy');
    setStepIdx((prev) => prev + 1);
  };

  useEffect(() => {
    return () => {
      if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  // Reverse Countdown effect
  useEffect(() => {
    if (currentChallenge !== 'countdown') return;
    setCountdownVal(5.0);
    setReversing(false);
    setNumDodged(false);
    setNumOffset(0);

    let val = 5.0;
    let goingUp = false;
    const id = window.setInterval(() => {
      if (!goingUp) {
        val = Math.round((val - 0.5) * 10) / 10;
        if (val <= 1.0) {
          val = 1.0;
          goingUp = true;
          setReversing(true);
          triggerMood('troll');
          soundEngine.playFakeDing();
        }
      } else {
        val = Math.round((val + 0.5) * 10) / 10;
        soundEngine.playTick(400 + Math.min(400, val * 25));
      }
      setCountdownVal(val);
    }, 420);

    return () => window.clearInterval(id);
  }, [currentChallenge]);

  // Don't Press countdown effect
  useEffect(() => {
    if (currentChallenge !== 'dontpress') return;
    const startTs = performance.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, dontPressGoal - (performance.now() - startTs) / 1000);
      setDontPressLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        advanceStep();
      }
    }, 80);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChallenge, dontPressGoal]);

  const handleSpeedTap = () => {
    if (isCelebratingWin) return;
    const now = performance.now();
    if (speedStartRef.current === null) {
      speedStartRef.current = now;
      const tick = (ts: number) => {
        if (speedStartRef.current === null) return;
        const left = 3000 - (ts - speedStartRef.current);
        if (left <= 0) {
          if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
          speedStartRef.current = null;
          setClicks(0);
          setSpeedLeftMs(3000);
          soundEngine.playFailBuzz();
          triggerFail(t('speedTimeout'));
          return;
        }
        setSpeedLeftMs(left);
        speedRafRef.current = requestAnimationFrame(tick);
      };
      speedRafRef.current = requestAnimationFrame(tick);
    }

    const next = clicks + 1;
    if (next === 10) {
      triggerMood('troll');
    }
    soundEngine.playTick(500 + next * 20);
    setClicks(next);

    if (next >= speedGoal) {
      if (speedRafRef.current !== null) cancelAnimationFrame(speedRafRef.current);
      speedStartRef.current = null;
      advanceStep();
    }
  };

  const handleJigsawChange = (val: number) => {
    setJigsawVal(val);
    if (!jigsawShifted && Math.abs(val - jigsawTarget) <= 6) {
      setJigsawShifted(true);
      triggerMood('troll');
      soundEngine.playFakeDing();
      setJigsawTarget((prev) => (prev > 65 ? prev - 18 : prev + 16));
    }
  };

  const handleJigsawVerify = () => {
    if (Math.abs(jigsawVal - jigsawTarget) <= 3) {
      advanceStep();
    } else {
      soundEngine.playFailBuzz();
      triggerFail(t('jigsawMiss'));
    }
  };

  const handleForceStopNumber = () => {
    if (!reversing) {
      soundEngine.playFailBuzz();
      triggerFail(t('waitTooEarly'));
      return;
    }
    if (!numDodged) {
      setNumDodged(true);
      setNumOffset(Math.random() < 0.5 ? -56 : 56);
      triggerMood('troll');
      soundEngine.playTick(820);
      return;
    }
    advanceStep();
  };

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      <CaptchaBot3DStage mood={botMood} moodNonce={moodNonce} />

      {!started && (
        <div className="w-full py-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTick(540);
              triggerMood('troll');
              setStarted(true);
            }}
            className="mx-auto flex w-full max-w-xs items-center justify-between rounded-2xl border-2 border-zinc-200 bg-zinc-50 px-5 py-4 text-left shadow-sm transition hover:border-orange-500"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-zinc-400 bg-white" />
              <span className="text-sm font-bold text-zinc-900">
                {t('notRobot')}
              </span>
            </span>
            <ShieldCheck className="h-6 w-6 text-orange-400" />
          </button>
          <p className="mt-3 text-center text-xs text-zinc-400">
            {t('checkboxHint')}
          </p>
        </div>
      )}

      {/* Challenge 1: Speed Test */}
      {currentChallenge === 'speed' && (
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span className="font-mono text-zinc-900">
              {(speedLeftMs / 1000).toFixed(2)}s
            </span>
          </div>

          <p className="text-center text-sm font-bold text-zinc-900">
            {t('speedPromptDynamic', { count: speedGoal })}
          </p>

          <div
            className={`flex w-full transition-all ${
              clicks >= 10 ? 'justify-end' : 'justify-start'
            }`}
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleSpeedTap();
              }}
              className="flex h-28 w-3/5 flex-col items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-md transition active:scale-[0.96]"
            >
              <span className="font-mono text-3xl font-extrabold tabular-nums">
                {clicks} / {speedGoal}
              </span>
              <span className="mt-1 text-xs font-semibold text-zinc-300">
                {t('tapFast')}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Challenge 2: 9 White Tiles + randomized hidden Skip spot */}
      {currentChallenge === 'grid' && (
        <div className="w-full space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>
              {skipSpot === 0 ? (
                <button
                  type="button"
                  onClick={advanceStep}
                  className="underline decoration-zinc-300 hover:text-zinc-900"
                >
                  {t('hiddenSkip')}
                </button>
              ) : (
                t('stepLabel', { step: stepIdx + 1, total: 3 })
              )}
            </span>
            {skipSpot === 1 ? (
              <button
                type="button"
                onClick={advanceStep}
                className="text-zinc-400 hover:text-zinc-900"
              >
                reCAPTCHA ({t('hiddenSkip')})
              </button>
            ) : (
              <span>reCAPTCHA</span>
            )}
          </div>

          <div className="rounded-xl bg-zinc-900 px-3 py-2 text-white">
            <p className="text-xs font-bold">{t('gridPrompt')}</p>
          </div>

          <div className="mx-auto grid max-w-[204px] grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200 bg-zinc-100 p-1.5">
            {Array.from({ length: 9 }).map((_, idx) => {
              const checked = selectedTiles.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    soundEngine.playTick(600);
                    setSelectedTiles((prev) =>
                      prev.includes(idx)
                        ? prev.filter((x) => x !== idx)
                        : [...prev, idx]
                    );
                  }}
                  className={`relative flex aspect-square items-center justify-center rounded-lg border bg-white transition ${
                    checked
                      ? 'border-zinc-900 ring-2 ring-zinc-900/20'
                      : 'border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  {checked && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            {skipSpot === 2 ? (
              <button
                type="button"
                onClick={advanceStep}
                className="text-[11px] font-medium text-zinc-400 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
              >
                {t('hiddenSkip')}
              </button>
            ) : (
              <span className="text-[10px] text-zinc-400">{t('gridClue')}</span>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playFailBuzz();
                setSelectedTiles([]);
                triggerFail(t('gridTrapFail'));
              }}
              className="rounded-xl bg-zinc-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
            >
              {t('verifyButton')}
            </button>
          </div>
        </div>
      )}

      {/* Challenge 3: Reverse Countdown */}
      {currentChallenge === 'countdown' && (
        <div className="w-full space-y-3 py-1 text-center">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span>{t('verifying')}</span>
          </div>

          <p className="text-sm font-bold text-zinc-900">
            {t('countdownPrompt')}
          </p>

          <div className="flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 py-6">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleForceStopNumber();
              }}
              style={{ transform: `translateX(${numOffset}px)` }}
              className="rounded-2xl px-6 py-2 font-mono text-5xl font-extrabold tabular-nums text-zinc-900 transition-transform duration-150 hover:bg-zinc-200/60 active:scale-95"
            >
              {countdownVal.toFixed(1)}
            </button>
            <p className="mt-2.5 text-xs font-medium text-zinc-400">
              {reversing ? t('reversingHint') : t('pleaseWait')}
            </p>
          </div>
        </div>
      )}

      {/* Challenge 4: Troll Jigsaw Alignment */}
      {currentChallenge === 'jigsaw' && (
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span>Puzzle</span>
          </div>
          <p className="text-center text-sm font-bold text-zinc-900">
            {t('jigsawPrompt')}
          </p>

          <div className="relative h-24 w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
            <div
              className="absolute top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-dashed border-zinc-900 bg-zinc-300/70 transition-all duration-150"
              style={{ left: `${jigsawTarget}%` }}
            />
            <div
              className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-orange-500 text-xs font-extrabold text-white shadow-md"
              style={{ left: `${jigsawVal}%` }}
            >
              QR
            </div>
          </div>

          <input
            type="range"
            min={8}
            max={92}
            step={1}
            value={jigsawVal}
            onChange={(e) => handleJigsawChange(Number(e.target.value))}
            className="w-full accent-orange-500"
          />

          <button
            type="button"
            onClick={handleJigsawVerify}
            className="w-full rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            {t('verifyButton')}
          </button>
        </div>
      )}

      {/* Challenge 5: Don't Press the Tempting Button */}
      {currentChallenge === 'dontpress' && (
        <div className="w-full space-y-3 py-1 text-center">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
            <span>{t('stepLabel', { step: stepIdx + 1, total: 3 })}</span>
            <span className="font-mono text-zinc-900">
              {dontPressLeft.toFixed(1)}s
            </span>
          </div>

          <p className="text-sm font-extrabold text-zinc-900">
            {t('dontPressPrompt', { sec: dontPressGoal.toFixed(1) })}
          </p>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              soundEngine.playFailBuzz();
              setDontPressLeft(dontPressGoal);
              triggerFail(t('dontPressFail'));
            }}
            className="w-full animate-pulse rounded-2xl bg-zinc-900 px-5 py-5 text-sm font-extrabold text-white shadow-md active:scale-95"
          >
            {t('dontPressTrapButton')}
          </button>
        </div>
      )}
    </div>
  );
}
