'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import { addCartoonOutline, createToonGradient } from './toonHelpers';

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

/** Project world (wx, wz) onto normalized 2D screen % (0..100) using the exact scene camera. */
const _projCam = (() => {
  const cam = new THREE.PerspectiveCamera(42, 320 / 255, 0.1, 30);
  cam.position.set(0, 3.15, 3.35);
  cam.lookAt(0, 0.16, 0.0);
  cam.updateMatrixWorld();
  return cam;
})();

function projectArenaToScreenPct(xPct: number, yPct: number): { sx: number; sy: number } {
  const { wx, wz } = pctToWorld(xPct, yPct);
  const v = new THREE.Vector3(wx, 0.36, wz).project(_projCam);
  return {
    sx: ((v.x + 1) / 2) * 100,
    sy: ((-v.y + 1) / 2) * 100,
  };
}

function randomSafePositions(count: number): Array<{ x: number; y: number }> {
  if (count <= 1) {
    return [{ x: 24 + Math.random() * 52, y: 26 + Math.random() * 48 }];
  }

  // Exact screen-space non-overlapping random placement for BIG mascots + BIG text pills
  const minScreenDx = 29; // ~93px on a 320px phone
  const minScreenDy = 38; // ~97px height (big mascot + big pill)

  for (let restart = 0; restart < 100; restart++) {
    const placed: Array<{ x: number; y: number; sx: number; sy: number }> = [];
    for (let attempt = 0; attempt < 250 && placed.length < count; attempt++) {
      const x = 14 + Math.random() * 72;
      const y = 18 + Math.random() * 64;
      const { sx, sy } = projectArenaToScreenPct(x, y);
      if (sx < 16 || sx > 84 || sy < 24 || sy > 84) continue;
      const overlaps = placed.some(
        (p) => Math.abs(p.sx - sx) < minScreenDx && Math.abs(p.sy - sy) < minScreenDy
      );
      if (!overlaps) {
        placed.push({ x, y, sx, sy });
      }
    }
    if (placed.length === count) {
      return placed.map(({ x, y }) => ({ x, y }));
    }
  }

  const organicFallback = [
    { x: 22, y: 24 },
    { x: 78, y: 26 },
    { x: 20, y: 76 },
    { x: 80, y: 74 },
  ];
  return organicFallback.slice(0, count);
}

/** Build a cute chubby 3D Toy Mascot mesh group with cartoon outline, eyes, arms, and generous hit sphere. */
function buildMascotMesh(
  buttonId: string,
  colorHex: number,
  isTiny: boolean,
  gradMap: THREE.DataTexture
): THREE.Group {
  const g = new THREE.Group();
  const radius = isTiny ? 0.22 : 0.30;

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 22, 22),
    new THREE.MeshToonMaterial({ color: colorHex, gradientMap: gradMap })
  );
  body.position.y = radius + 0.04;
  body.scale.set(1.08, 0.94, 1.0);
  body.userData = { buttonId };
  addCartoonOutline(body, 1.07);
  g.add(body);

  // Glossy cartoon eyes
  [-0.085, 0.085].forEach((ex) => {
    const eyeScale = isTiny ? 0.72 : 1.0;
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.068 * eyeScale, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sclera.position.set(ex * eyeScale, radius * 1.18, radius * 0.86);
    sclera.scale.set(1, 1.15, 0.5);
    addCartoonOutline(sclera, 1.1);
    g.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.033 * eyeScale, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x18181b })
    );
    pupil.position.set(ex * eyeScale, radius * 1.17, radius * 0.97);
    g.add(pupil);
  });

  // Rosy cheeks + cute smile
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  [-0.145, 0.145].forEach((cx) => {
    const s = isTiny ? 0.7 : 1.0;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036 * s, 10, 10), cheekMat);
    cheek.position.set(cx * s, radius * 0.90, radius * 0.86);
    cheek.scale.set(1.2, 0.75, 0.5);
    g.add(cheek);
  });

  // Tiny stubby feet & side hands
  [-0.1, 0.1].forEach((fx) => {
    const s = isTiny ? 0.7 : 1.0;
    const foot = new THREE.Mesh(
      new THREE.SphereGeometry(0.065 * s, 12, 12),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    foot.position.set(fx * s, 0.05 * s, 0.04);
    foot.scale.set(1, 0.7, 1.3);
    addCartoonOutline(foot, 1.1);
    g.add(foot);
  });

  [-1, 1].forEach((side) => {
    const s = isTiny ? 0.7 : 1.0;
    const arm = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 * s, 10, 10),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    arm.position.set(side * (radius + 0.04), radius * 0.95, 0.02);
    addCartoonOutline(arm, 1.12);
    g.add(arm);
  });

  // Invisible generous tap sphere so pressing anywhere on the 3D mascot hits reliably
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(isTiny ? 0.34 : 0.42, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitSphere.position.y = radius + 0.04;
  hitSphere.userData = { buttonId };
  g.add(hitSphere);

  return g;
}

/** Map 2D arena percentage (x: 0..100, y: 0..100) cleanly inside the visible 3D stage. */
function pctToWorld(xPct: number, yPct: number): { wx: number; wz: number } {
  const wx = ((xPct - 50) / 50) * 1.25;
  const wz = ((yPct - 50) / 50) * 0.85;
  return { wx, wz };
}

/**
 * Cute 3D Cartoon Dodging Boss (Parallel 3D Mode — preserves 2D DodgingBossGame untouched).
 * Renders chubby 3D toy mascots hopping around a pastel 3D stadium with synced crisp label pills,
 * blackout spotlight, magnetic dodge, and full-screen celebration / boom FX.
 */
export function DodgingBoss3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.dodgingBoss');
  const locale = useLocale();
  const isThai = locale === 'th';
  const realLabel = isThai ? 'รับลิงก์' : 'Unlock';
  const decoyPool = isThai ? DECOYS_TH : DECOYS_EN;

  const [hits, setHits] = useState(0);
  const [blackout, setBlackout] = useState(false);
  const [bonusFakeBanner, setBonusFakeBanner] = useState(false);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);
  const [buttons, setButtons] = useState<BossButtonItem[]>([
    { id: 'real', label: realLabel, isReal: true, x: 50, y: 50, variant: 'dark' },
  ]);
  const [screenCoords, setScreenCoords] = useState<
    Record<string, { left: number; top: number }>
  >({});

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const buttonsRef = useRef(buttons);
  const hitsRef = useRef(hits);
  const blackoutRef = useRef(blackout);
  const celebratingRef = useRef(isCelebratingWin);
  const patrolRafRef = useRef<number | null>(null);
  const patrolAngleRef = useRef(Math.random() * Math.PI * 2);
  const pointerWorldRef = useRef<{ wx: number; wz: number }>({ wx: 0, wz: 0 });
  const winTimerRef = useRef<number | null>(null);
  const handlePressRef = useRef<(item: BossButtonItem) => void>(() => {});

  useEffect(() => {
    buttonsRef.current = buttons;
  }, [buttons]);
  useEffect(() => {
    hitsRef.current = hits;
  }, [hits]);
  useEffect(() => {
    blackoutRef.current = blackout;
  }, [blackout]);
  useEffect(() => {
    celebratingRef.current = isCelebratingWin;
  }, [isCelebratingWin]);
  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  const spawnRound = useCallback(
    (nextHits: number) => {
      if (nextHits === 2) {
        const decoyCount = 3; // 4 big mascots -> organic random layout with zero overlap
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
        const positions = randomSafePositions(4);
        const realIdx = Math.floor(Math.random() * 4);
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
    if (hits !== 2 || isCelebratingWin) return;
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
  }, [hits, isCelebratingWin]);

  // Hit 4 (hits === 3): Shapeshifter every 1.25s
  useEffect(() => {
    if (hits !== 3 || isCelebratingWin) return;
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
  }, [hits, decoyPool, realLabel, isCelebratingWin]);

  // Hit 5 & Bonus 6/5: fast patrolling tiny orb!
  useEffect(() => {
    if ((hits !== 4 && hits !== 5) || isCelebratingWin) return;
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
  }, [hits, isCelebratingWin]);

  // Three.js Toybox Stadium Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 255;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff7ed);

    const camera = new THREE.PerspectiveCamera(aspect < 1.3 ? 44 : 38, aspect, 0.1, 30);
    camera.position.set(0, 3.15, 3.35);
    camera.lookAt(0, 0.16, 0.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();

    const ambient = new THREE.AmbientLight(0xffffff, 0.92);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    keyLight.position.set(2.5, 5.0, 3.0);
    scene.add(keyLight);

    // Flashlight SpotLight for blackout moments
    const spotLight = new THREE.SpotLight(0xfff7ed, 0, 10, Math.PI / 5, 0.5);
    spotLight.position.set(0, 3.0, 1.2);
    scene.add(spotLight);
    scene.add(spotLight.target);

    // Clean pastel round-oval Toybox Stage (spacious for up to 8 mascots without clipping!)
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.92, 2.02, 0.16, 48),
      new THREE.MeshToonMaterial({ color: 0xfde6cd, gradientMap: gradMap })
    );
    floor.position.set(0, -0.08, 0);
    floor.scale.set(1.26, 1.0, 0.90);
    addCartoonOutline(floor, 1.022);
    scene.add(floor);

    // Pool of 3D mascot meshes keyed by button id
    const mascotMap = new Map<
      string,
      { group: THREE.Group; isTiny: boolean; variant: string }
    >();

    // Raycaster so tapping directly on any 3D mascot triggers the exact same action as its button
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const onCanvasPointerDown = (e: PointerEvent) => {
      if (blackoutRef.current || celebratingRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = Array.from(mascotMap.values()).map((m) => m.group);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.buttonId) {
          obj = obj.parent;
        }
        const btnId = obj?.userData?.buttonId as string | undefined;
        if (btnId) {
          const item = buttonsRef.current.find((b) => b.id === btnId);
          if (item) {
            e.preventDefault();
            handlePressRef.current(item);
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 255;
      const a = w / h;
      camera.fov = a < 1.3 ? 46 : 40;
      camera.aspect = a;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const tSec = now * 0.001;
      const curBtns = buttonsRef.current;
      const isBlackout = blackoutRef.current;
      const isTinyMode = hitsRef.current >= 4;
      const isVictory = celebratingRef.current;

      // Sync background & blackout lighting
      if (isBlackout) {
        scene.background = new THREE.Color(0x18181b);
        ambient.intensity = 0.14;
        keyLight.intensity = 0.15;
        spotLight.intensity = 18;
        spotLight.target.position.set(
          pointerWorldRef.current.wx,
          0,
          pointerWorldRef.current.wz
        );
      } else {
        scene.background = new THREE.Color(0xfff7ed);
        ambient.intensity = 0.92;
        keyLight.intensity = 1.2;
        spotLight.intensity = 0;
      }

      // Remove unused mascots
      const activeIds = new Set(curBtns.map((b) => `${hitsRef.current}-${b.id}-${b.variant}`));
      for (const [k, entry] of mascotMap.entries()) {
        if (!activeIds.has(k)) {
          scene.remove(entry.group);
          mascotMap.delete(k);
        }
      }

      const nextCoords: Record<string, { left: number; top: number }> = {};
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 255;

      curBtns.forEach((btn, idx) => {
        const key = `${hitsRef.current}-${btn.id}-${btn.variant}`;
        let entry = mascotMap.get(key);
        if (!entry) {
          const color = isTinyMode && btn.isReal
            ? 0xf97316
            : btn.variant === 'light'
              ? 0xfef3c7
              : 0xff7a1a;
          // Keep full-size chubby mascot body in every mode (no tiny shrinking!)
          const group = buildMascotMesh(btn.id, color, false, gradMap);
          scene.add(group);
          entry = { group, isTiny: false, variant: btn.variant ?? 'dark' };
          mascotMap.set(key, entry);
        }

        const { wx, wz } = pctToWorld(btn.x, btn.y);
        const hopSpeed = isVictory ? 16 : isTinyMode ? 12 : 6.5;
        const hopY = isVictory
          ? Math.abs(Math.sin(tSec * hopSpeed)) * 0.42
          : Math.abs(Math.sin(tSec * hopSpeed + idx)) * 0.08;

        const mascotScale = curBtns.length >= 4 ? 1.10 : 1.25;
        entry.group.scale.setScalar(mascotScale);

        // Smooth interpolation for magnetic dodge
        entry.group.position.x += (wx - entry.group.position.x) * 0.35;
        entry.group.position.z += (wz - entry.group.position.z) * 0.35;
        entry.group.position.y = hopY;
        entry.group.rotation.y = isVictory
          ? tSec * 10
          : Math.sin(tSec * 2.4 + idx) * 0.25;

        // Project 3D head position to 2D pill coordinates (clamped inside container)
        projVec.set(
          entry.group.position.x,
          entry.group.position.y + (entry.isTiny ? 0.60 : 0.72 * mascotScale),
          entry.group.position.z
        );
        projVec.project(camera);
        const rawLeft = ((projVec.x + 1) / 2) * w;
        const rawTop = ((-projVec.y + 1) / 2) * h;
        nextCoords[btn.id] = {
          left: Math.max(42, Math.min(w - 42, rawLeft)),
          top: Math.max(32, Math.min(h - 14, rawTop)),
        };
      });

      setScreenCoords(nextCoords);
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onCanvasPointerDown);
      renderer.dispose();
    };
  }, []);

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    pointerWorldRef.current = pctToWorld(px, py);

    if (hits > 1 || isCelebratingWin) return;
    setButtons((prev) =>
      prev.map((b) => {
        if (!b.isReal) return b;
        const dx = b.x - px;
        const dy = b.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 24 && dist > 0.1) {
          const push = hits === 1 ? 6.5 : 4.5;
          const nx = Math.max(15, Math.min(85, b.x + (dx / dist) * push));
          const ny = Math.max(18, Math.min(82, b.y + (dy / dist) * push));
          return { ...b, x: nx, y: ny };
        }
        return b;
      })
    );
  };

  const handlePressButton = (item: BossButtonItem) => {
    if (isCelebratingWin) return;
    const now = performance.now();

    if (!item.isReal) {
      soundEngine.playFailBuzz();
      setScreenFx({ type: 'explode', id: now });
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
    setScreenFx({ type: 'celebrate', id: now });

    if (nextHits === DISPLAY_GOAL) {
      soundEngine.playFakeDing();
      setHits(nextHits);
      setBonusFakeBanner(true);
      spawnRound(nextHits);
      return;
    }

    if (nextHits >= TRUE_GOAL) {
      setIsCelebratingWin(true);
      soundEngine.playSuccessStep();
      winTimerRef.current = window.setTimeout(() => {
        onWin();
      }, 1150);
      return;
    }

    setHits(nextHits);
    spawnRound(nextHits);
  };

  handlePressRef.current = handlePressButton;

  const isTiny = hits >= 4;

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {hits} / {DISPLAY_GOAL}
        </span>
      </div>

      {/* 3D Toybox Arena + Synced Crisp Label Pills */}
      <div
        ref={arenaRef}
        onPointerMove={handleArenaPointerMove}
        className="relative mt-3 h-[245px] w-full overflow-hidden rounded-2xl border border-orange-200/80 bg-orange-50 shadow-inner sm:h-[265px]"
      >
        <div ref={mountRef} className="h-full w-full" />

        {bonusFakeBanner && (
          <div className="pointer-events-none absolute inset-x-4 top-2.5 z-20 animate-bounce rounded-xl bg-zinc-900 px-3 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
            {t('bonus6of5')}
          </div>
        )}

        {!blackout &&
          buttons.map((btn) => {
            const pos = screenCoords[btn.id];
            const left = pos ? `${pos.left}px` : `${btn.x}%`;
            const top = pos ? `${pos.top}px` : `${btn.y}%`;
            return (
              <button
                key={`${hits}-${btn.id}`}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handlePressButton(btn);
                }}
                className={`absolute z-10 whitespace-nowrap font-black shadow-md active:scale-95 ${
                  isTiny && btn.isReal
                    ? 'flex h-12 w-12 items-center justify-center rounded-full border-2 border-zinc-900 bg-orange-500 text-base text-white'
                    : btn.variant === 'light'
                      ? 'rounded-xl border-2 border-zinc-900 bg-white px-3.5 py-1.5 text-sm text-zinc-900'
                      : 'rounded-xl border-2 border-zinc-900 bg-zinc-900 px-3.5 py-1.5 text-sm text-white'
                }`}
                style={{
                  left,
                  top,
                  transform: 'translate(-50%, -100%)',
                }}
              >
                {isTiny && btn.isReal ? (hits === 5 ? '+1' : 'OK') : btn.label}
              </button>
            );
          })}
      </div>

      <p className="mt-2.5 text-center text-[11px] text-zinc-400">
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
