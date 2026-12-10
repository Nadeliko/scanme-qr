'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import { addCartoonOutline, createToonGradient } from './toonHelpers';

const CANVAS_W = 320;
const CANVAS_H = 350;
const DOT_RADIUS = 8;
const TOUCH_Y_OFFSET_PX = 34;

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

  if (progress > 0.78) {
    const wobble = ((progress - 0.78) / 0.22) * Math.sin(timeSec * 3.1) * 12;
    return CANVAS_W / 2 + offset * 0.72 + wobble;
  }

  return CANVAS_W / 2 + offset;
}

function corridorHalfWidth(y: number): number {
  const progress = Math.max(0, Math.min(1, (CANVAS_H - 34 - y) / (CANVAS_H - 68)));
  return 38 - progress * 15;
}

function getGateBlockRatio(timeSec: number, phase: number, speed: number): number {
  const raw = (Math.sin(timeSec * speed + phase) + 1) / 2;
  return Math.max(0, (raw - 0.18) / 0.82);
}

/** Map 2D maze coords (x: 0..320, y: 0..350) -> 3D board coords (wx, wz). */
function mazeToWorld(x: number, y: number): { wx: number; wz: number } {
  const wx = ((x - CANVAS_W / 2) / (CANVAS_W / 2)) * 1.55;
  const wz = ((y - CANVAS_H / 2) / (CANVAS_H / 2)) * 1.70;
  return { wx, wz };
}

function worldToMaze(wx: number, wz: number): { x: number; y: number } {
  const x = (wx / 1.55) * (CANVAS_W / 2) + CANVAS_W / 2;
  const y = (wz / 1.70) * (CANVAS_H / 2) + CANVAS_H / 2;
  return { x, y };
}

const SCALE_X = 1.55 / (CANVAS_W / 2);
const SCALE_Z = 1.70 / (CANVAS_H / 2);

/**
 * Cute 3D Cartoon Shaky Maze (Parallel 3D Mode — preserves 2D ShakyMazeGame untouched).
 * Renders a tilted pastel 3D Toybox Marble Maze with raised walls, sliding 3D red gates,
 * a cute orange marble mascot with eyes, and full-screen explosion/confetti effects.
 */
export function ShakyMaze3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.shakyMaze');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cfgRef = useRef<MazeConfig>(createMazeConfig());
  const draggingRef = useRef(false);
  const isTouchRef = useRef(false);
  const fingerWorldRef = useRef<{ wx: number; wz: number } | null>(null);
  const dotRef = useRef({
    x: corridorCenterX(CANVAS_H - 34, 0, cfgRef.current),
    y: CANVAS_H - 34,
  });
  const timeRef = useRef(0);
  const wonRef = useRef(false);
  const winTimerRef = useRef<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'playing'>('idle');
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  const resetDot = useCallback(
    (triggerFail: boolean, reason?: string) => {
      draggingRef.current = false;
      fingerWorldRef.current = null;
      setStatus('idle');
      if (triggerFail) {
        cfgRef.current = createMazeConfig();
        setScreenFx({ type: 'explode', id: performance.now() });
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
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 290;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff7ed);

    const camera = new THREE.PerspectiveCamera(aspect < 1.15 ? 44 : 38, aspect, 0.1, 30);
    camera.position.set(0, 4.45, 2.35);
    camera.lookAt(0, 0, 0.05);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();
    scene.add(new THREE.AmbientLight(0xffffff, 0.94));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    keyLight.position.set(2.2, 5.2, 3.0);
    scene.add(keyLight);

    // Cream corridor path floor
    const boardFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.14, 3.6),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradMap })
    );
    boardFloor.position.set(0, -0.07, 0);
    addCartoonOutline(boardFloor, 1.018);
    scene.add(boardFloor);

    // Raised 3D Left & Right Maze Walls (48 slices along Z for crisp smooth curves)
    const SLICES = 46;
    const sliceDepth = (3.44 / SLICES) * 1.18;
    const wallMat = new THREE.MeshToonMaterial({
      color: 0x3f3f46,
      gradientMap: gradMap,
    });
    const wallTopMat = new THREE.MeshToonMaterial({
      color: 0xfdba74,
      gradientMap: gradMap,
    });
    const leftWalls: THREE.Mesh[] = [];
    const rightWalls: THREE.Mesh[] = [];
    const wallGeo = new THREE.BoxGeometry(1, 0.22, sliceDepth);
    const capGeo = new THREE.BoxGeometry(1, 0.04, sliceDepth);

    for (let i = 0; i <= SLICES; i++) {
      const lw = new THREE.Mesh(wallGeo, wallMat);
      const lCap = new THREE.Mesh(capGeo, wallTopMat);
      lCap.position.y = 0.12;
      lw.add(lCap);
      scene.add(lw);
      leftWalls.push(lw);

      const rw = new THREE.Mesh(wallGeo, wallMat);
      const rCap = new THREE.Mesh(capGeo, wallTopMat);
      rCap.position.y = 0.12;
      rw.add(rCap);
      scene.add(rw);
      rightWalls.push(rw);
    }

    // 2 Moving 3D Red Gates
    const GATE1_Y = 215;
    const GATE2_Y = 120;
    const GATE_H = 12;
    const gateMat = new THREE.MeshToonMaterial({
      color: 0xef4444,
      gradientMap: gradMap,
    });
    const gateGeo = new THREE.BoxGeometry(1, 0.24, GATE_H * SCALE_Z);
    const gatePairs = [GATE1_Y, GATE2_Y].map((gy) => {
      const leftBar = new THREE.Mesh(gateGeo, gateMat);
      const rightBar = new THREE.Mesh(gateGeo, gateMat);
      scene.add(leftBar);
      scene.add(rightBar);
      return { y: gy, leftBar, rightBar };
    });

    // Finish Goal Pad + Spinning Star
    const finishPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.21, 0.05, 24),
      new THREE.MeshToonMaterial({ color: 0x10b981, gradientMap: gradMap })
    );
    scene.add(finishPad);

    const goalStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap: gradMap })
    );
    goalStar.position.y = 0.25;
    addCartoonOutline(goalStar, 1.12);
    finishPad.add(goalStar);

    // Start Pad
    const startPad = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.025, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    startPad.rotation.x = Math.PI / 2;
    scene.add(startPad);

    // Cute 3D Orange Marble Mascot Player
    const playerGroup = new THREE.Group();
    const marble = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 22, 22),
      new THREE.MeshToonMaterial({ color: 0xff7a1a, gradientMap: gradMap })
    );
    marble.position.y = 0.12;
    addCartoonOutline(marble, 1.1);
    playerGroup.add(marble);

    [-0.042, 0.042].forEach((ex) => {
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      sclera.position.set(ex, 0.16, 0.095);
      playerGroup.add(sclera);

      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x18181b })
      );
      pupil.position.set(ex, 0.16, 0.118);
      playerGroup.add(pupil);
    });
    scene.add(playerGroup);

    // Subtle finger guide ring on touch
    const fingerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.11, 20),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
    );
    fingerRing.rotation.x = -Math.PI / 2;
    fingerRing.position.y = 0.02;
    fingerRing.visible = false;
    scene.add(fingerRing);

    // Raycast pointer onto horizontal ground plane (y = 0)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const pointerToMaze = (clientX: number, clientY: number, isTouch: boolean) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const adjY = isTouch ? clientY - TOUCH_Y_OFFSET_PX : clientY;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((adjY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        return {
          maze: worldToMaze(hitPoint.x, hitPoint.z),
          world: { wx: hitPoint.x, wz: hitPoint.z },
        };
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (wonRef.current) return;
      e.preventDefault();
      isTouchRef.current = e.pointerType === 'touch';

      // For initial grab, check raw tap near start pad (or offset tap)
      const rawPt = pointerToMaze(e.clientX, e.clientY, false);
      const adjPt = pointerToMaze(e.clientX, e.clientY, isTouchRef.current);
      if (!rawPt || !adjPt) return;

      const dot = dotRef.current;
      const distRaw = Math.hypot(rawPt.maze.x - dot.x, rawPt.maze.y - dot.y);
      const distAdj = Math.hypot(adjPt.maze.x - dot.x, adjPt.maze.y - dot.y);
      if (Math.min(distRaw, distAdj) <= 36) {
        draggingRef.current = true;
        fingerWorldRef.current = rawPt.world;
        setStatus('playing');
        soundEngine.playTick(440);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current || wonRef.current) return;
      const isTouch = e.pointerType === 'touch' || isTouchRef.current;
      const adjPt = pointerToMaze(e.clientX, e.clientY, isTouch);
      const rawPt = pointerToMaze(e.clientX, e.clientY, false);
      if (!adjPt || !rawPt) return;

      fingerWorldRef.current = rawPt.world;
      dotRef.current = {
        x: Math.max(8, Math.min(CANVAS_W - 8, adjPt.maze.x)),
        y: Math.max(8, Math.min(CANVAS_H - 8, adjPt.maze.y)),
      };

      const finishCx = corridorCenterX(30, timeRef.current, cfgRef.current);
      if (Math.hypot(dotRef.current.x - finishCx, dotRef.current.y - 30) < 20) {
        wonRef.current = true;
        draggingRef.current = false;
        soundEngine.playSuccessStep();
        setScreenFx({ type: 'celebrate', id: performance.now() });
        winTimerRef.current = window.setTimeout(() => {
          onWin();
        }, 1150);
      }
    };

    const onPointerUp = () => {
      if (draggingRef.current && !wonRef.current) {
        resetDot(true, t('liftedFinger'));
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 290;
      const a = w / h;
      camera.fov = a < 1.15 ? 44 : 38;
      camera.aspect = a;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTs = performance.now();
    let rafId = 0;

    const renderLoop = (now: number) => {
      rafId = window.requestAnimationFrame(renderLoop);
      const timeSec = (now - startTs) / 1000;
      timeRef.current = timeSec;
      const cfg = cfgRef.current;

      // Update left & right raised 3D walls along the corridor
      const boardHalfW = 1.64;
      for (let i = 0; i <= SLICES; i++) {
        const y = 16 + ((CANVAS_H - 32) * i) / SLICES;
        const cx = corridorCenterX(y, timeSec, cfg);
        const hw = corridorHalfWidth(y);
        const leftEdgeW = mazeToWorld(cx - hw, y).wx;
        const rightEdgeW = mazeToWorld(cx + hw, y).wx;
        const wz = mazeToWorld(cx, y).wz;

        const lwWidth = Math.max(0.08, leftEdgeW - -boardHalfW);
        leftWalls[i].scale.set(lwWidth, 1, 1);
        leftWalls[i].position.set(-boardHalfW + lwWidth / 2, 0.11, wz);

        const rwWidth = Math.max(0.08, boardHalfW - rightEdgeW);
        rightWalls[i].scale.set(rwWidth, 1, 1);
        rightWalls[i].position.set(boardHalfW - rwWidth / 2, 0.11, wz);
      }

      // Update 2 Moving Red Gates + Collision
      const gates = [
        { pair: gatePairs[0], phase: cfg.gate1Phase },
        { pair: gatePairs[1], phase: cfg.gate2Phase },
      ];
      for (const { pair, phase } of gates) {
        const cx = corridorCenterX(pair.y, timeSec, cfg);
        const hw = corridorHalfWidth(pair.y);
        const closedRatio = getGateBlockRatio(timeSec, phase, cfg.gateSpeed);
        const barLen = hw * 0.88 * closedRatio;
        const barW = Math.max(0.02, barLen * SCALE_X);
        const wz = mazeToWorld(cx, pair.y).wz;
        const leftEdgeW = mazeToWorld(cx - hw, pair.y).wx;
        const rightEdgeW = mazeToWorld(cx + hw, pair.y).wx;

        pair.leftBar.scale.set(barW, 1, 1);
        pair.leftBar.position.set(leftEdgeW + barW / 2, 0.12, wz);

        pair.rightBar.scale.set(barW, 1, 1);
        pair.rightBar.position.set(rightEdgeW - barW / 2, 0.12, wz);

        if (draggingRef.current && !wonRef.current) {
          const { x, y } = dotRef.current;
          if (Math.abs(y - pair.y) < GATE_H / 2 + DOT_RADIUS - 3) {
            const gapHalf = hw - barLen;
            if (Math.abs(x - cx) + DOT_RADIUS - 3 > gapHalf) {
              resetDot(true, t('hitGate'));
            }
          }
        }
      }

      // Update Start & Finish Goal
      const finishCx = corridorCenterX(30, timeSec, cfg);
      const finishW = mazeToWorld(finishCx, 30);
      finishPad.position.set(finishW.wx, 0.025, finishW.wz);
      goalStar.rotation.y = timeSec * 3.5;

      const startCx = corridorCenterX(CANVAS_H - 34, timeSec, cfg);
      const startW = mazeToWorld(startCx, CANVAS_H - 34);
      startPad.position.set(startW.wx, 0.02, startW.wz);

      // Wall Collision check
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

      // Position Cute 3D Marble Mascot
      const dotW = mazeToWorld(dotRef.current.x, dotRef.current.y);
      if (wonRef.current) {
        playerGroup.position.set(
          finishW.wx,
          Math.abs(Math.sin(timeSec * 14)) * 0.35,
          finishW.wz
        );
        playerGroup.rotation.y = timeSec * 10;
      } else {
        playerGroup.position.set(dotW.wx, 0, dotW.wz);
        playerGroup.rotation.y = Math.sin(timeSec * 3) * 0.2;
      }

      // Touch finger ring guide
      if (draggingRef.current && isTouchRef.current && fingerWorldRef.current) {
        fingerRing.visible = true;
        fingerRing.position.set(
          fingerWorldRef.current.wx,
          0.02,
          fingerWorldRef.current.wz
        );
      } else {
        fingerRing.visible = false;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.dispose();
    };
  }, [onWin, resetDot, t]);

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
          {status === 'playing' ? t('dragging') : t('dragStart')}
        </span>
      </div>

      {/* Interactive 3D Toybox Marble Maze */}
      <div className="mt-2.5 h-[290px] w-full overflow-hidden rounded-2xl border-2 border-zinc-900 bg-orange-50 shadow-inner sm:h-[320px]">
        <div ref={mountRef} className="h-full w-full touch-none" />
      </div>

      <p className="mt-2 text-center text-[11px] text-zinc-400">
        {t('wobbleHint')}
      </p>
    </div>
  );
}
