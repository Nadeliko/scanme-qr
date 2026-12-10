'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import {
  addCartoonOutline,
  addNormalExtrudedOutline,
  createToonGradient,
} from './toonHelpers';

type TrafficLight = 'green' | 'yellow' | 'red';

interface SliderRoundConfig {
  flipsRequired: number;
  oilPull: number;
  greenMs: number;
  redMs: number;
}

function createSliderConfig(): SliderRoundConfig {
  return {
    flipsRequired: Math.random() < 0.5 ? 2 : 1,
    oilPull: 0.45 + Math.random() * 0.25,
    greenMs: 1600 + Math.floor(Math.random() * 700),
    redMs: 1050 + Math.floor(Math.random() * 450),
  };
}

/**
 * Cute 3D Cartoon Slippery Slider (Parallel 3D Mode — preserves 2D SlipperySliderGame untouched).
 * Features a 3D icy oil-track with a chubby orange mascot sliding along it,
 * a standing 3D Traffic Light pole (Red / Yellow / Green), flipping 3D Goal Star,
 * and full-screen explosion / confetti effects.
 */
export function SlipperySlider3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.slipperySlider');
  const [config, setConfig] = useState<SliderRoundConfig>(() => createSliderConfig());
  const [progress, setProgress] = useState(0);
  const [direction, setDirection] = useState<'right' | 'left'>('right');
  const [flipsDone, setFlipsDone] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [light, setLight] = useState<TrafficLight>('green');
  const [holdGoalPct, setHoldGoalPct] = useState(0);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const progressRef = useRef(0);
  const prevProgressRef = useRef(0);
  const directionRef = useRef<'right' | 'left'>('right');
  const flipsDoneRef = useRef(0);
  const configRef = useRef(config);
  const lightRef = useRef<TrafficLight>('green');
  const redFreezeAnchorRef = useRef<number | null>(null);
  const lastMoveTimeRef = useRef(0);
  const goalHoldStartRef = useRef<number | null>(null);
  const kickTriggeredRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const wonRef = useRef(false);
  const winTimerRef = useRef<number | null>(null);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  const resetRound = (reason: string) => {
    draggingRef.current = false;
    setDragging(false);
    directionRef.current = 'right';
    setDirection('right');
    flipsDoneRef.current = 0;
    setFlipsDone(0);
    progressRef.current = 0;
    setProgress(0);
    goalHoldStartRef.current = null;
    setHoldGoalPct(0);
    kickTriggeredRef.current = false;
    redFreezeAnchorRef.current = null;
    const nextCfg = createSliderConfig();
    configRef.current = nextCfg;
    setConfig(nextCfg);
    setScreenFx({ type: 'explode', id: performance.now() });
    soundEngine.playFailBuzz();
    onFail(reason);
  };

  // Red Light / Green Light cycle
  useEffect(() => {
    let timerId = 0;
    let cancelled = false;

    const scheduleNext = (current: TrafficLight) => {
      if (cancelled) return;
      const cfg = configRef.current;
      const delay =
        current === 'green'
          ? cfg.greenMs
          : current === 'yellow'
            ? 480
            : cfg.redMs;

      timerId = window.setTimeout(() => {
        if (cancelled || wonRef.current) return;
        const next: TrafficLight =
          current === 'green' ? 'yellow' : current === 'yellow' ? 'red' : 'green';
        lightRef.current = next;
        setLight(next);
        if (next === 'yellow') {
          soundEngine.playTick(700);
        } else if (next === 'red') {
          redFreezeAnchorRef.current = progressRef.current;
          soundEngine.playTick(280);
        } else {
          redFreezeAnchorRef.current = null;
          soundEngine.playTick(600);
        }
        scheduleNext(next);
      }, delay);
    };

    scheduleNext('green');
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);

  // Oil pull-back + goal hold physics
  useEffect(() => {
    const step = () => {
      if (wonRef.current) return;
      const now = performance.now();
      const idleMs = now - lastMoveTimeRef.current;
      const cfg = configRef.current;
      const dir = directionRef.current;
      const p = progressRef.current;
      const curLight = lightRef.current;

      const atFinalGoal =
        flipsDoneRef.current >= cfg.flipsRequired &&
        ((dir === 'right' && p >= 93) || (dir === 'left' && p <= 7));

      if (draggingRef.current && atFinalGoal) {
        if (!kickTriggeredRef.current && curLight !== 'red') {
          kickTriggeredRef.current = true;
          soundEngine.playTick(320);
          progressRef.current = dir === 'right' ? 82 : 18;
          setProgress(progressRef.current);
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        if (goalHoldStartRef.current === null) {
          goalHoldStartRef.current = now;
        }
        const heldMs = now - goalHoldStartRef.current;
        setHoldGoalPct(Math.min(100, (heldMs / 550) * 100));
        if (heldMs >= 550) {
          wonRef.current = true;
          draggingRef.current = false;
          setDragging(false);
          soundEngine.playSuccessStep();
          setScreenFx({ type: 'celebrate', id: performance.now() });
          winTimerRef.current = window.setTimeout(() => {
            onWin();
          }, 1150);
          return;
        }
      } else {
        goalHoldStartRef.current = null;
        setHoldGoalPct(0);

        if (curLight === 'red' && draggingRef.current) {
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        const pull = !draggingRef.current
          ? 2.8
          : idleMs > 90
            ? 1.4
            : cfg.oilPull;

        if (dir === 'right' && p > 0) {
          progressRef.current = Math.max(0, p - pull);
          setProgress(progressRef.current);
        } else if (dir === 'left' && p < 100) {
          progressRef.current = Math.min(100, p + pull);
          setProgress(progressRef.current);
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Three.js Icy Oil Track + Traffic Light + Cute Mascot
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 170;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff7ed); // Warm pastel cream matching QReating & pastel seesaw

    const camera = new THREE.PerspectiveCamera(aspect < 1.6 ? 42 : 36, aspect, 0.1, 40);
    // Centered top-down 3/4 view so seesaw + mascot + goal sit DEAD-CENTER with generous margins!
    camera.position.set(0.0, 2.75, 3.85);
    camera.lookAt(0, 0.86, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();
    scene.add(new THREE.AmbientLight(0xffffff, 0.96));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    keyLight.position.set(2.5, 5.5, 4.0);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffedd5, 0.55);
    fillLight.position.set(-3.0, 2.0, 2.0);
    scene.add(fillLight);

    // ---------------- COHESIVE WARM PASTEL PLAYGROUND BACKGROUND ----------------
    // Soft warm peach-cream ground mat matching the seesaw palette
    const grassLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.0, 0.25, 48),
      new THREE.MeshToonMaterial({ color: 0xfde6cd, gradientMap: gradMap })
    );
    grassLawn.position.set(0, -0.125, -0.4);
    scene.add(grassLawn);

    // Soft pastel mint-sage background hills harmonizing with the seesaw's mint legs
    [
      { x: -2.4, y: -0.1, z: -3.2, r: 1.65, c: 0xd1fae5 },
      { x: 0.4, y: -0.2, z: -3.8, r: 2.1, c: 0xa7f3d0 },
      { x: 2.6, y: -0.1, z: -3.1, r: 1.6, c: 0xd1fae5 },
    ].forEach((h) => {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(h.r, 24, 18),
        new THREE.MeshToonMaterial({ color: h.c, gradientMap: gradMap })
      );
      hill.scale.set(1.4, 0.65, 0.8);
      hill.position.set(h.x, h.y, h.z);
      scene.add(hill);
    });

    // Cute Pastel Mint Lollipop Trees matching the seesaw's pastel mint palette
    const makeTree = (tx: number, tz: number, s = 1.0) => {
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.72 * s, 12),
        new THREE.MeshToonMaterial({ color: 0xd97706, gradientMap: gradMap })
      );
      trunk.position.y = 0.36 * s;
      tg.add(trunk);

      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(0.42 * s, 20, 18),
        new THREE.MeshToonMaterial({ color: 0x6ee7b7, gradientMap: gradMap })
      );
      canopy.position.y = 0.88 * s;
      addCartoonOutline(canopy, 1.055);
      tg.add(canopy);
      tg.position.set(tx, 0, tz);
      scene.add(tg);
    };
    makeTree(-2.15, -1.75, 0.95);
    makeTree(2.25, -1.85, 1.05);

    // Fluffy drifting white cartoon clouds
    const clouds: THREE.Group[] = [];
    [
      { x: -1.8, y: 1.95, z: -3.0, s: 0.9 },
      { x: 1.7, y: 2.05, z: -3.4, s: 1.05 },
    ].forEach((cl) => {
      const cg = new THREE.Group();
      const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [
        { x: -0.25, y: 0, r: 0.22 },
        { x: 0, y: 0.08, r: 0.30 },
        { x: 0.27, y: 0, r: 0.21 },
      ].forEach((p) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(p.r, 14, 14), cMat);
        puff.position.set(p.x, p.y, 0);
        cg.add(puff);
      });
      cg.scale.setScalar(cl.s);
      cg.position.set(cl.x, cl.y, cl.z);
      scene.add(cg);
      clouds.push(cg);
    });

    // Floating Rounded Traffic Lantern in the sky
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(0, 1.72, -0.55);
    scene.add(lanternGroup);

    const lanternRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.038, 16, 32),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradMap })
    );
    addCartoonOutline(lanternRing, 1.08);
    lanternGroup.add(lanternRing);

    const lanternOrbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const lanternOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 24, 24),
      lanternOrbMat
    );
    lanternGroup.add(lanternOrb);

    // ---------------- AI 15K-TRI SHADOWLESS SEESAW (cute_seesaw_ai.glb) ----------------
    // Rocking pivot group at y = 0.27 -> even at max tilt (0.14 rad), low edge stays above ground!
    const seesawGroup = new THREE.Group();
    seesawGroup.position.set(0, 0.27, 0);
    scene.add(seesawGroup);

    let disposed = false;
    const loader = new GLTFLoader();
    loader.load('/models/prank/cute_seesaw_ai.glb', (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      // Seat model bottom cleanly at y = 0 inside seesawGroup (sits on top of pivotBlock, zero ground clipping!)
      model.scale.setScalar(1.25);
      model.position.set(0, 0.0, 0);
      const meshesToOutline: THREE.Mesh[] = [];
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.material instanceof THREE.MeshStandardMaterial) {
            child.material.roughness = 0.52;
            child.material.metalness = 0.0;
          }
          meshesToOutline.push(child);
        }
      });
      // Apply crisp, watertight smooth-normal cartoon ink outline around the 15k GLB!
      meshesToOutline.forEach((m) => addNormalExtrudedOutline(m, 0.022));
      seesawGroup.add(model);
    });

    // Cute Spinning Goal Star sitting above the high end of the rail
    const goalGroup = new THREE.Group();
    const goalStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap: gradMap })
    );
    goalStar.position.y = 0.36;
    addCartoonOutline(goalStar, 1.12);
    goalGroup.add(goalStar);
    goalGroup.position.set(1.26, 1.10, 0);
    seesawGroup.add(goalGroup);

    // Cute 3D Orange Mascot Buddy riding & sliding on the rocking seesaw plank!
    const buddy = new THREE.Group();
    const bBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 28, 28),
      new THREE.MeshToonMaterial({ color: 0xff7a1a, gradientMap: gradMap })
    );
    bBody.position.y = 0.22;
    bBody.scale.set(1.06, 0.94, 1.0);
    addCartoonOutline(bBody, 1.07);
    buddy.add(bBody);

    [-0.072, 0.072].forEach((ex) => {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.054, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      s.position.set(ex, 0.26, 0.19);
      s.scale.set(1, 1.15, 0.5);
      addCartoonOutline(s, 1.09);
      buddy.add(s);

      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.027, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x18181b })
      );
      p.position.set(ex, 0.26, 0.218);
      buddy.add(p);
    });

    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    [-0.12, 0.12].forEach((cx) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), cheekMat);
      c.position.set(cx, 0.18, 0.19);
      c.scale.set(1.2, 0.75, 0.5);
      buddy.add(c);
    });

    const leftArm = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 14, 14),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    leftArm.position.set(-0.24, 0.22, 0.04);
    addCartoonOutline(leftArm, 1.1);
    buddy.add(leftArm);

    const rightArm = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 14, 14),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    rightArm.position.set(0.24, 0.22, 0.04);
    addCartoonOutline(rightArm, 1.1);
    buddy.add(rightArm);

    seesawGroup.add(buddy);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 170;
      const a = w / h;
      camera.fov = a < 1.6 ? 40 : 33;
      camera.aspect = a;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const tSec = now * 0.001;
      const p = progressRef.current;
      const vel = p - prevProgressRef.current;
      prevProgressRef.current = p;

      // Gentle cloud drift
      clouds.forEach((c, i) => {
        c.position.x = (i === 0 ? -1.8 : 1.7) + Math.sin(tSec * 0.25 + i * 2) * 0.45;
      });

      // Update glowing Traffic Lantern
      const curL = lightRef.current;
      lanternOrbMat.color.setHex(
        curL === 'red' ? 0xef4444 : curL === 'yellow' ? 0xfacc15 : 0x22c55e
      );
      lanternGroup.position.y = 1.72 + Math.sin(tSec * 3.2) * 0.04;
      const lanternPulse = curL === 'red' ? 1.15 + Math.sin(tSec * 18) * 0.08 : 1.0;
      lanternGroup.scale.setScalar(lanternPulse);

      // Smoothly tilt the 15k AI seesaw upward toward the active GOAL end!
      const isRight = directionRef.current === 'right';
      const targetTilt = isRight ? 0.14 : -0.14;
      seesawGroup.rotation.z += (targetTilt - seesawGroup.rotation.z) * 0.12;

      // Move Goal Star to the high end of the top rail
      const targetGoalX = isRight ? 1.26 : -1.26;
      goalGroup.position.x += (targetGoalX - goalGroup.position.x) * 0.18;
      goalStar.rotation.y = tSec * 3.8;

      // Slide Mascot cleanly along the top balance rail (y = 1.07 in seesawGroup local space)
      const wx = ((p - 50) / 50) * 1.18;
      buddy.position.x = wx;
      buddy.position.z = 0;

      if (wonRef.current) {
        buddy.position.y = 1.07 + Math.abs(Math.sin(tSec * 14)) * 0.36;
        buddy.rotation.y = tSec * 9;
        buddy.rotation.z = 0;
      } else {
        buddy.position.y = curL === 'red' ? 1.07 : 1.07 + Math.abs(Math.sin(tSec * 8)) * 0.02;
        buddy.rotation.z = Math.max(-0.32, Math.min(0.32, -vel * 0.07));
        buddy.rotation.y = isRight ? 0.22 : -0.22;
        leftArm.position.y = 0.22 + Math.sin(tSec * 9) * 0.04;
        rightArm.position.y = 0.22 - Math.sin(tSec * 9) * 0.04;
      }

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track || wonRef.current) return;
    const rect = track.getBoundingClientRect();
    const handleW = 52;
    const usable = Math.max(1, rect.width - handleW);
    const rawPct = ((clientX - rect.left - handleW / 2) / usable) * 100;
    const clamped = Math.max(0, Math.min(100, rawPct));

    if (lightRef.current === 'red') {
      const anchor = redFreezeAnchorRef.current ?? progressRef.current;
      if (Math.abs(clamped - anchor) > 4.5) {
        resetRound(t('redLightFail'));
      }
      return;
    }

    const blended = progressRef.current + (clamped - progressRef.current) * 0.55;
    progressRef.current = blended;
    lastMoveTimeRef.current = performance.now();
    setProgress(blended);

    const cfg = configRef.current;
    const dir = directionRef.current;

    if (flipsDoneRef.current < cfg.flipsRequired) {
      if (dir === 'right' && blended >= 94) {
        flipsDoneRef.current += 1;
        setFlipsDone(flipsDoneRef.current);
        directionRef.current = 'left';
        setDirection('left');
        progressRef.current = 96;
        setProgress(96);
        soundEngine.playFakeDing();
        onFail(t('flippedTaunt'));
      } else if (dir === 'left' && blended <= 6) {
        flipsDoneRef.current += 1;
        setFlipsDone(flipsDoneRef.current);
        directionRef.current = 'right';
        setDirection('right');
        progressRef.current = 4;
        setProgress(4);
        soundEngine.playFakeDing();
        onFail(t('flippedAgainTaunt'));
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (wonRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    lastMoveTimeRef.current = performance.now();
    if (lightRef.current === 'red') {
      redFreezeAnchorRef.current = progressRef.current;
    }
    soundEngine.playTick(480);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    goalHoldStartRef.current = null;
    setHoldGoalPct(0);
    soundEngine.playFailBuzz();
  };

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      {/* Traffic Light Status Bar */}
      <div
        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
          light === 'red'
            ? 'border-red-500 bg-red-600 text-white'
            : light === 'yellow'
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              light === 'red'
                ? 'bg-white animate-ping'
                : light === 'yellow'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
          />
          {light === 'red'
            ? t('lightRed')
            : light === 'yellow'
              ? t('lightYellow')
              : t('lightGreen')}
        </span>
        <span className="font-mono text-[11px]">
          {flipsDone}/{config.flipsRequired}
        </span>
      </div>

      {/* 3D Icy Oil Track + Traffic Light + Sliding Buddy */}
      <div className="mt-2 h-[165px] w-full overflow-hidden rounded-2xl border border-orange-200/80 bg-orange-50 shadow-inner sm:h-[185px]">
        <div ref={mountRef} className="h-full w-full" />
      </div>

      <p className="mt-2 text-center text-xs font-medium text-zinc-500">
        {flipsDone > 0
          ? direction === 'left'
            ? t('flippedInstruction')
            : t('flippedRightInstruction')
          : t('instruction')}
      </p>

      {/* Tactile Slider Handle Track */}
      <div className="mt-2 w-full">
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative flex h-14 w-full cursor-grab items-center overflow-hidden rounded-2xl border-2 p-1 transition-colors ${
            light === 'red'
              ? 'border-red-500 bg-red-50'
              : 'border-zinc-300 bg-zinc-100'
          } ${dragging ? 'cursor-grabbing' : ''}`}
        >
          <div className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
            {direction === 'left' ? (
              <>
                <ArrowLeft className="h-4 w-4 animate-pulse text-zinc-900" />
                <span className="text-zinc-800">{t('slideBackLabel')}</span>
              </>
            ) : (
              <>
                <span>{t('slideLabel')}</span>
                <ArrowRight className="h-4 w-4 animate-pulse" />
              </>
            )}
          </div>

          <div
            className={`pointer-events-none absolute top-1 bottom-1 z-20 flex items-center justify-center rounded-xl text-white shadow-md transition-colors ${
              light === 'red' ? 'bg-red-600' : 'bg-orange-500'
            }`}
            style={{
              left: `calc(${progress}% - ${(progress / 100) * 56}px + 4px)`,
              width: '52px',
            }}
          >
            <GripVertical className="h-5 w-5" />
          </div>
        </div>

        {holdGoalPct > 0 && (
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full bg-emerald-600 transition-all duration-75"
              style={{ width: `${holdGoalPct}%` }}
            />
          </div>
        )}

        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] font-semibold text-zinc-400">
          <span>{direction === 'left' ? t('goalHere') : '0%'}</span>
          <span>{direction === 'right' ? t('goalHere') : '0%'}</span>
        </div>
      </div>
    </div>
  );
}
