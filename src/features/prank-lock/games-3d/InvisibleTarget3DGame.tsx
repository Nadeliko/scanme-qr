'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Radar } from 'lucide-react';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import { addCartoonOutline, createToonGradient } from './toonHelpers';

const MAX_TAPS = 8;

type TempLevel = 'cold' | 'warm' | 'hot' | 'fire';

const TEMP_COLOR_HEX: Record<TempLevel, number> = {
  cold: 0x38bdf8,
  warm: 0xfbbf24,
  hot: 0xf97316,
  fire: 0xef4444,
};

function randomTarget() {
  return {
    x: 16 + Math.random() * 68,
    y: 16 + Math.random() * 68,
  };
}

interface SonarRingFx {
  mesh: THREE.Mesh;
  birth: number;
  life: number;
  maxScale: number;
}

interface ParticleFx {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  birth: number;
  life: number;
}

interface TapPin {
  mesh: THREE.Mesh;
}

interface GhostRevealState {
  mode: 'hidden' | 'escape' | 'win';
  xPct: number;
  yPct: number;
  startMs: number;
}

/**
 * Cute 3D Cartoon Invisible Radar Hunt (Parallel 3D Mode — preserves 2D untouched).
 * Clean straight-on 3D radar arena with soft sweeping beam, expanding 3D Hot/Cold sonar
 * ripples, trail pins, and a cute 3D ghost-cloak mascot that pops out and teleports once
 * before being caught on round 2.
 */
export function InvisibleTarget3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.invisibleTarget');
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [target, setTarget] = useState(() => randomTarget());
  const [foundOnce, setFoundOnce] = useState(false);
  const [tapsLeft, setTapsLeft] = useState(MAX_TAPS);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);
  const [lastPing, setLastPing] = useState<{
    x: number;
    y: number;
    temp: TempLevel;
  } | null>(null);

  const sonarQueueRef = useRef<
    Array<{ xPct: number; yPct: number; temp: TempLevel }>
  >([]);
  const clearPinsNonceRef = useRef(0);
  const ghostRevealRef = useRef<GhostRevealState>({
    mode: 'hidden',
    xPct: 50,
    yPct: 50,
    startMs: 0,
  });
  const winTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  const handleArenaTap = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isCelebratingWin) return;
      const arena = arenaRef.current;
      if (!arena) return;
      const rect = arena.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      const dist = Math.hypot(x - target.x, y - target.y);
      const now = performance.now();

      // Hit! (within 13% radius)
      if (dist <= 13) {
        if (!foundOnce) {
          // Troll twist: mascot pops out, laughs & teleports once!
          ghostRevealRef.current = {
            mode: 'escape',
            xPct: target.x,
            yPct: target.y,
            startMs: now,
          };
          clearPinsNonceRef.current += 1;
          setFoundOnce(true);
          setTarget(randomTarget());
          setTapsLeft(MAX_TAPS);
          setLastPing(null);
          soundEngine.playFakeDing();
          onFail(t('escapedOnce'));
          return;
        }

        // Caught on Round 2 -> Cute mascot celebration + Full-screen Confetti!
        ghostRevealRef.current = {
          mode: 'win',
          xPct: target.x,
          yPct: target.y,
          startMs: now,
        };
        setIsCelebratingWin(true);
        setScreenFx({ type: 'celebrate', id: now });
        soundEngine.playSuccessStep();
        winTimerRef.current = window.setTimeout(() => {
          onWin();
        }, 1250);
        return;
      }

      const temp: TempLevel =
        dist <= 22 ? 'fire' : dist <= 36 ? 'hot' : dist <= 54 ? 'warm' : 'cold';

      soundEngine.playTick(
        temp === 'fire' ? 920 : temp === 'hot' ? 720 : temp === 'warm' ? 520 : 340
      );
      sonarQueueRef.current.push({ xPct: x, yPct: y, temp });
      setLastPing({ x, y, temp });

      const nextLeft = tapsLeft - 1;
      if (nextLeft <= 0) {
        soundEngine.playFailBuzz();
        setScreenFx({ type: 'explode', id: now });
        clearPinsNonceRef.current += 1;
        ghostRevealRef.current = {
          mode: 'hidden',
          xPct: 50,
          yPct: 50,
          startMs: 0,
        };
        setFoundOnce(false);
        setTarget(randomTarget());
        setTapsLeft(MAX_TAPS);
        setLastPing(null);
        onFail(t('outOfTaps'));
        return;
      }
      setTapsLeft(nextLeft);
    },
    [foundOnce, isCelebratingWin, onFail, onWin, t, tapsLeft, target.x, target.y]
  );

  // Three.js Clean 3D Radar Arena + Sonar Ripples + Cute Ghost-Cloak Mascot
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 256;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfafaf9);

    // Orthographic camera so 0..100% arena coordinates map 1:1 cleanly to 3D world space!
    const halfH = 1.5;
    let halfW = halfH * (width / Math.max(height, 1));
    const camera = new THREE.OrthographicCamera(
      -halfW,
      halfW,
      halfH,
      -halfH,
      0.1,
      20
    );
    camera.position.set(0, 0, 8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xf1f5f9, 1.25));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(2, 4, 6);
    scene.add(dirLight);

    // Clean concentric radar rings + soft crosshairs in background
    const gridGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.85,
    });
    [0.48, 0.96, 1.44].forEach((r) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.012, r + 0.012, 64),
        ringMat
      );
      ring.position.z = -0.05;
      gridGroup.add(ring);
    });

    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.7,
    });
    const hLine = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.018), lineMat);
    hLine.position.z = -0.05;
    gridGroup.add(hLine);
    const vLine = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 3.2), lineMat);
    vLine.position.z = -0.05;
    gridGroup.add(vLine);
    scene.add(gridGroup);

    // Subtle sweeping radar wedge beam
    const sweepGeo = new THREE.CircleGeometry(1.46, 32, 0, Math.PI / 5);
    const sweepMat = new THREE.MeshBasicMaterial({
      color: 0xfdba74,
      transparent: true,
      opacity: 0.18,
    });
    const sweepMesh = new THREE.Mesh(sweepGeo, sweepMat);
    sweepMesh.position.z = -0.03;
    scene.add(sweepMesh);

    // Build Cute 3D Cartoon Ghost-Cloak Mascot (hidden until found!)
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;

    const cloakMat = new THREE.MeshToonMaterial({
      color: 0xff7a1a,
      gradientMap: gradMap,
    });
    const headMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 24, 24),
      cloakMat
    );
    headMesh.position.y = 0.1;
    addCartoonOutline(headMesh, 1.09);
    ghostGroup.add(headMesh);

    const skirtMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.34, 0.3, 24),
      cloakMat
    );
    skirtMesh.position.y = -0.1;
    addCartoonOutline(skirtMesh, 1.09);
    ghostGroup.add(skirtMesh);

    // Cute white eyes + dark pupils + rosy cheeks
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

    [-0.1, 0.1].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), whiteMat);
      eye.position.set(ex, 0.13, 0.24);
      ghostGroup.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), pupilMat);
      pupil.position.set(ex, 0.13, 0.3);
      ghostGroup.add(pupil);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), cheekMat);
      cheek.position.set(ex * 1.6, 0.04, 0.23);
      cheek.scale.set(1.2, 0.75, 0.6);
      ghostGroup.add(cheek);
    });

    // Little golden star hat on top
    const hatMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.18, 12),
      new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap: gradMap })
    );
    hatMesh.position.set(0.06, 0.42, 0);
    hatMesh.rotation.z = -0.25;
    addCartoonOutline(hatMesh, 1.12);
    ghostGroup.add(hatMesh);

    ghostGroup.position.z = 0.6;
    scene.add(ghostGroup);

    // FX Containers
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);
    const pinsGroup = new THREE.Group();
    scene.add(pinsGroup);

    const activeRings: SonarRingFx[] = [];
    const activeParticles: ParticleFx[] = [];
    const activePins: TapPin[] = [];

    const unitRingGeo = new THREE.RingGeometry(0.86, 1.0, 48);
    const pinGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const particleGeo = new THREE.SphereGeometry(0.045, 12, 12);

    const pctToWorld = (xPct: number, yPct: number) => ({
      x: ((xPct / 100) * 2 - 1) * halfW,
      y: (1 - (yPct / 100) * 2) * halfH,
    });

    const spawnSonar = (
      xPct: number,
      yPct: number,
      temp: TempLevel,
      now: number
    ) => {
      const pos = pctToWorld(xPct, yPct);
      const color = TEMP_COLOR_HEX[temp];

      // 1) Persistent soft colored 3D dot pin so player remembers previous taps
      const pMat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.35,
        transparent: true,
        opacity: 0.78,
      });
      const pin = new THREE.Mesh(pinGeo, pMat);
      pin.position.set(pos.x, pos.y, 0.08);
      pinsGroup.add(pin);
      activePins.push({ mesh: pin });

      // 2) Dual expanding 3D sonar ripple rings
      [0, 120].forEach((delay, idx) => {
        const rMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: idx === 0 ? 0.85 : 0.55,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(unitRingGeo, rMat);
        ring.position.set(pos.x, pos.y, 0.06 + idx * 0.01);
        ring.scale.setScalar(0.08);
        fxGroup.add(ring);
        activeRings.push({
          mesh: ring,
          birth: now + delay,
          life: temp === 'fire' ? 540 : 660,
          maxScale: temp === 'fire' ? 0.78 : temp === 'hot' ? 0.7 : 0.62,
        });
      });

      // 3) Extra bright sparks if hot / fire!
      const sparkCount = temp === 'fire' ? 10 : temp === 'hot' ? 5 : 0;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 0.9 + Math.random() * 0.9;
        const sMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfef08a : color,
          transparent: true,
          opacity: 0.95,
        });
        const p = new THREE.Mesh(particleGeo, sMat);
        p.position.set(pos.x, pos.y, 0.16);
        fxGroup.add(p);
        activeParticles.push({
          mesh: p,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          vz: 0.6 + Math.random() * 0.5,
          birth: now,
          life: 460 + Math.random() * 140,
        });
      }
    };

    const spawnPuff = (xPct: number, yPct: number, now: number) => {
      const pos = pctToWorld(xPct, yPct);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const speed = 1.2 + Math.random() * 1.1;
        const sMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfdba74 : 0xffffff,
          transparent: true,
          opacity: 0.95,
        });
        const p = new THREE.Mesh(particleGeo, sMat);
        p.position.set(pos.x, pos.y, 0.3);
        fxGroup.add(p);
        activeParticles.push({
          mesh: p,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          vz: 0.9,
          birth: now,
          life: 520,
        });
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 256;
      halfW = halfH * (w / Math.max(h, 1));
      camera.left = -halfW;
      camera.right = halfW;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastClearNonce = clearPinsNonceRef.current;
    let lastGhostStart = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      // Rotate soft radar sweep beam
      sweepMesh.rotation.z -= dt * 1.45;

      // Clear old trail pins when round resets or mascot teleports
      if (clearPinsNonceRef.current !== lastClearNonce) {
        lastClearNonce = clearPinsNonceRef.current;
        while (activePins.length > 0) {
          const pin = activePins.pop();
          if (pin) {
            pinsGroup.remove(pin.mesh);
            (pin.mesh.material as THREE.Material).dispose();
          }
        }
      }

      // Process queued sonar taps
      while (sonarQueueRef.current.length > 0) {
        const item = sonarQueueRef.current.shift();
        if (item) spawnSonar(item.xPct, item.yPct, item.temp, now);
      }

      // Animate Cute Ghost Mascot on escape or win
      const gr = ghostRevealRef.current;
      if (gr.mode === 'escape') {
        const elapsed = now - gr.startMs;
        if (gr.startMs !== lastGhostStart) {
          lastGhostStart = gr.startMs;
          spawnPuff(gr.xPct, gr.yPct, now);
        }
        if (elapsed < 720) {
          ghostGroup.visible = true;
          const pos = pctToWorld(gr.xPct, gr.yPct);
          const u = elapsed / 720;
          // Pop up, wiggle playfully, then vanish with a spin!
          const scale =
            u < 0.25
              ? THREE.MathUtils.lerp(0.1, 1.18, u / 0.25)
              : u < 0.72
                ? 1.05 + Math.sin(u * 28) * 0.06
                : THREE.MathUtils.lerp(1.05, 0.01, (u - 0.72) / 0.28);
          ghostGroup.position.set(pos.x, pos.y + Math.sin(u * Math.PI) * 0.28, 0.6);
          ghostGroup.scale.setScalar(Math.max(0.01, scale));
          ghostGroup.rotation.y = u > 0.72 ? (u - 0.72) * 24 : Math.sin(u * 22) * 0.35;
        } else {
          ghostGroup.visible = false;
        }
      } else if (gr.mode === 'win') {
        const elapsed = now - gr.startMs;
        if (gr.startMs !== lastGhostStart) {
          lastGhostStart = gr.startMs;
          spawnPuff(gr.xPct, gr.yPct, now);
        }
        ghostGroup.visible = true;
        const pos = pctToWorld(gr.xPct, gr.yPct);
        const u = Math.min(1, elapsed / 320);
        // Glide to center and bounce happily!
        const cx = THREE.MathUtils.lerp(pos.x, 0, u);
        const cy = THREE.MathUtils.lerp(pos.y, 0, u);
        const bounce = Math.abs(Math.sin(elapsed * 0.014)) * 0.25;
        ghostGroup.position.set(cx, cy + bounce, 0.8);
        ghostGroup.scale.setScalar(1.35);
        ghostGroup.rotation.y = elapsed * 0.006;
      } else {
        ghostGroup.visible = false;
      }

      // Update expanding sonar rings
      for (let i = activeRings.length - 1; i >= 0; i--) {
        const r = activeRings[i];
        const age = now - r.birth;
        if (age < 0) continue;
        const u = age / r.life;
        if (u >= 1) {
          fxGroup.remove(r.mesh);
          (r.mesh.material as THREE.Material).dispose();
          activeRings.splice(i, 1);
          continue;
        }
        const easeOut = 1 - Math.pow(1 - u, 3);
        r.mesh.scale.setScalar(0.08 + easeOut * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8;
      }

      // Update particles
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        const age = now - p.birth;
        const u = age / p.life;
        if (u >= 1) {
          fxGroup.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          activeParticles.splice(i, 1);
          continue;
        }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(Math.max(0.01, 1 - u));
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - u;
      }

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      activeRings.forEach((r) => (r.mesh.material as THREE.Material).dispose());
      activeParticles.forEach((p) => (p.mesh.material as THREE.Material).dispose());
      activePins.forEach((p) => (p.mesh.material as THREE.Material).dispose());
      unitRingGeo.dispose();
      pinGeo.dispose();
      particleGeo.dispose();
      sweepGeo.dispose();
      renderer.dispose();
    };
  }, []);

  const pingBadgeClass =
    lastPing?.temp === 'fire'
      ? 'border-red-500 bg-red-500 text-white shadow-red-500/30'
      : lastPing?.temp === 'hot'
        ? 'border-orange-500 bg-orange-500 text-white shadow-orange-500/30'
        : lastPing?.temp === 'warm'
          ? 'border-amber-400 bg-amber-400 text-amber-950 shadow-amber-400/30'
          : 'border-sky-400 bg-sky-500 text-white shadow-sky-500/30';

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{foundOnce ? t('round2Instruction') : t('instruction')}</span>
        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {t('tapsLeft', { count: tapsLeft })}
        </span>
      </div>

      <div
        ref={arenaRef}
        onPointerDown={handleArenaTap}
        className="relative mt-4 flex h-64 w-full cursor-crosshair items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-[#fafaf9] shadow-inner"
      >
        <div ref={mountRef} className="h-full w-full" />

        {!lastPing && !isCelebratingWin && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-zinc-400">
            <Radar className="h-7 w-7 animate-pulse text-orange-400" />
            <span className="mt-1.5 rounded-full bg-white/85 px-3 py-0.5 text-xs font-semibold text-zinc-500 shadow-sm">
              {t('tapAnywhere')}
            </span>
          </div>
        )}

        {lastPing && !isCelebratingWin && (
          <div
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-[145%] rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold shadow-md transition-all duration-150 ${pingBadgeClass}`}
            style={{
              left: `${Math.min(86, Math.max(14, lastPing.x))}%`,
              top: `${Math.min(88, Math.max(18, lastPing.y))}%`,
            }}
          >
            {t(`temp.${lastPing.temp}`)}
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-[11px] text-zinc-400">
        {t('radarHint')}
      </p>
    </div>
  );
}
