'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Play } from 'lucide-react';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';

interface PadDef {
  id: number;
  label: string;
  idleHex: number;
  idleCss: string;
  litHex: number;
  litCss: string;
  glowHex: number;
  freq: number;
}

const INITIAL_PADS: PadDef[] = [
  {
    id: 0,
    label: 'A',
    idleHex: 0x202026,
    idleCss: '#18181b',
    litHex: 0x10b981,
    litCss: '#10b981',
    glowHex: 0x6ee7b7,
    freq: 440,
  },
  {
    id: 1,
    label: 'B',
    idleHex: 0x292930,
    idleCss: '#27272a',
    litHex: 0x0ea5e9,
    litCss: '#0ea5e9',
    glowHex: 0x7dd3fc,
    freq: 554,
  },
  {
    id: 2,
    label: 'C',
    idleHex: 0x33333b,
    idleCss: '#323238',
    litHex: 0xf59e0b,
    litCss: '#f59e0b',
    glowHex: 0xfcd34d,
    freq: 659,
  },
  {
    id: 3,
    label: 'D',
    idleHex: 0x3f3f48,
    idleCss: '#3f3f46',
    litHex: 0xf43f5e,
    litCss: '#f43f5e',
    glowHex: 0xfda4af,
    freq: 880,
  },
];

const TOTAL_ROUNDS = 5;
const ROUND_LENGTHS = [2, 3, 4, 5, 6];

// 2x2 grid slot centers in 3D space (matching 2D grid-cols-2 proportions)
const SLOT_COORDS: Array<{ x: number; y: number }> = [
  { x: -1.16, y: 0.66 }, // Top-Left
  { x: 1.16, y: 0.66 },  // Top-Right
  { x: -1.16, y: -0.66 }, // Bottom-Left
  { x: 1.16, y: -0.66 },  // Bottom-Right
];

const PAD_W = 2.02;
const PAD_H = 1.06;
const PAD_RADIUS = 0.24;
const PAD_DEPTH = 0.22;

function createSequence(len: number): number[] {
  return Array.from({ length: len }, () => Math.floor(Math.random() * 4));
}

function swapTwoSlots(order: number[]): number[] {
  const copy = [...order];
  const i = Math.floor(Math.random() * 4);
  const j = (i + 1 + Math.floor(Math.random() * 3)) % 4;
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

/** Create a centered 2D rounded-rectangle Shape for 3D extrusion. */
function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Create a clean, modern flat-matte letter texture (zero dated glossy bars or shadows). */
function createCleanLetterTexture(letter: string, bgCss: string): THREE.CanvasTexture {
  const w = 512;
  const h = 272;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const r = 58;
    ctx.clearRect(0, 0, w, h);

    // Clean flat rounded background matching 2D Tailwind rounded-2xl aesthetic
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fillStyle = bgCss;
    ctx.fill();

    // Crisp, modern sans-serif letter (clean like 2D)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 108px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, w / 2, h / 2 + 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface BurstEffect {
  kind: 'ring' | 'spark';
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  birth: number;
  life: number;
}

/**
 * 3D Arcade Keycap Edition of Simon Troll (Parallel 3D Mode — preserves 2D untouched).
 * Keeps the clean, straight-on 2x2 rounded-rectangle layout of the 2D game, upgraded
 * with beveled 3D keycaps, press depth, 3D shockwave rings, sparkle bursts, and smooth
 * 3D leap-swap animations.
 */
export function SimonTroll3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.simonTroll');
  const [roundIdx, setRoundIdx] = useState(0);
  const [sequence, setSequence] = useState<number[]>(() =>
    createSequence(ROUND_LENGTHS[0])
  );
  // slotOrder[slotIdx] = padId (0..3)
  const [slotOrder, setSlotOrder] = useState<number[]>([0, 1, 2, 3]);
  const [phase, setPhase] = useState<'ready' | 'watching' | 'input'>('ready');
  const [litId, setLitId] = useState<number | null>(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const slotOrderRef = useRef(slotOrder);
  const litIdRef = useRef(litId);
  const phaseRef = useRef(phase);
  const celebratingRef = useRef(isCelebratingWin);
  const swapAnimStartRef = useRef<Record<number, number>>({});
  const pressAnimRef = useRef<Record<number, number>>({});
  const burstQueueRef = useRef<Array<{ padId: number; color: number }>>([]);
  const shakeUntilRef = useRef(0);
  const handlePadTapRef = useRef<(padId: number) => void>(() => {});
  const winTimerRef = useRef<number | null>(null);

  useEffect(() => {
    slotOrderRef.current = slotOrder;
  }, [slotOrder]);
  useEffect(() => {
    litIdRef.current = litId;
  }, [litId]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    celebratingRef.current = isCelebratingWin;
  }, [isCelebratingWin]);
  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  const triggerSwap = useCallback(() => {
    setSlotOrder((prev) => {
      const next = swapTwoSlots(prev);
      const now = performance.now();
      for (let s = 0; s < 4; s++) {
        if (prev[s] !== next[s]) {
          swapAnimStartRef.current[next[s]] = now;
        }
      }
      return next;
    });
  }, []);

  // Playback sequence after player clicks Ready
  useEffect(() => {
    if (phase !== 'watching') return;
    let cancelled = false;
    setSlotOrder([0, 1, 2, 3]);
    setInputIdx(0);

    const timers: number[] = [];
    const stepMs = 580;

    sequence.forEach((padId, step) => {
      const tOn = window.setTimeout(() => {
        if (cancelled) return;
        setLitId(padId);
        pressAnimRef.current[padId] = performance.now();
        burstQueueRef.current.push({
          padId,
          color: INITIAL_PADS[padId].glowHex,
        });
        soundEngine.playTick(INITIAL_PADS[padId].freq);
      }, 360 + step * stepMs);

      const tOff = window.setTimeout(() => {
        if (cancelled) return;
        setLitId(null);
      }, 360 + step * stepMs + 360);

      timers.push(tOn, tOff);
    });

    const tReady = window.setTimeout(() => {
      if (cancelled) return;
      triggerSwap();
      soundEngine.playFakeDing();
      setPhase('input');
    }, 360 + sequence.length * stepMs + 160);

    timers.push(tReady);
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [phase, sequence, playNonce, triggerSwap]);

  // Swap 2 pads EVERY 1.0 SECOND while player is inputting!
  useEffect(() => {
    if (phase !== 'input' || isCelebratingWin) return;
    const id = window.setInterval(() => {
      triggerSwap();
      soundEngine.playTick(320);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, isCelebratingWin, triggerSwap]);

  const handleStartWatching = () => {
    soundEngine.playTick(520);
    setPlayNonce((n) => n + 1);
    setPhase('watching');
  };

  const handlePadTap = useCallback(
    (padId: number) => {
      if (phase !== 'input' || isCelebratingWin) return;
      const pad = INITIAL_PADS[padId];
      if (!pad) return;

      const now = performance.now();
      pressAnimRef.current[padId] = now;
      setLitId(padId);
      burstQueueRef.current.push({ padId, color: pad.glowHex });
      window.setTimeout(() => {
        setLitId((cur) => (cur === padId ? null : cur));
      }, 170);

      if (padId !== sequence[inputIdx]) {
        soundEngine.playFailBuzz();
        shakeUntilRef.current = now + 420;
        setScreenFx({ type: 'explode', id: now });
        setRoundIdx(0);
        setSequence(createSequence(ROUND_LENGTHS[0]));
        setSlotOrder([0, 1, 2, 3]);
        setInputIdx(0);
        setPhase('ready');
        onFail(t('wrongOrder'));
        return;
      }

      soundEngine.playTick(pad.freq);
      const nextInput = inputIdx + 1;
      if (nextInput >= sequence.length) {
        const nextRound = roundIdx + 1;
        setScreenFx({ type: 'celebrate', id: now });
        if (nextRound >= TOTAL_ROUNDS) {
          setIsCelebratingWin(true);
          soundEngine.playSuccessStep();
          winTimerRef.current = window.setTimeout(() => {
            onWin();
          }, 1150);
          return;
        }
        soundEngine.playSuccessStep();
        setRoundIdx(nextRound);
        setSequence(createSequence(ROUND_LENGTHS[nextRound]));
        setSlotOrder([0, 1, 2, 3]);
        setInputIdx(0);
        setPhase('ready');
        return;
      }
      setInputIdx(nextInput);
    },
    [inputIdx, isCelebratingWin, onFail, onWin, phase, roundIdx, sequence, t]
  );

  useEffect(() => {
    handlePadTapRef.current = handlePadTap;
  }, [handlePadTap]);

  // Three.js Straight-On 3D Rounded-Rect Keycap Grid + 3D Shockwave & Sparkle FX
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 240;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);

    const fitCamera = (w: number, h: number) => {
      const a = w / Math.max(h, 1);
      camera.aspect = a;
      // Fit the 2x2 grid cleanly with balanced breathing room
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const distForHeight = 1.46 / Math.tan(vFovRad / 2);
      const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * a);
      const distForWidth = 2.44 / Math.tan(hFovRad / 2);
      const zDist = Math.max(distForHeight, distForWidth);
      // Very subtle upward viewing angle to show crisp 3D keycap edge depth
      camera.position.set(0, -0.34, zDist);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    fitCamera(width, height);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Clean, soft studio lighting (smooth matte clay / Apple 3D feel)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xe4e4e7, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(2.0, 3.8, 5.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xf8fafc, 0.45);
    rimLight.position.set(-3.0, -2.5, 3.0);
    scene.add(rimLight);

    // Minimalist recessed slot beds (subtle light zinc like a custom mechanical keyboard)
    const slotShape = createRoundedRectShape(PAD_W + 0.06, PAD_H + 0.06, PAD_RADIUS + 0.03);
    const slotGeo = new THREE.ShapeGeometry(slotShape);
    const slotMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f5 });
    SLOT_COORDS.forEach((sc) => {
      const slotMesh = new THREE.Mesh(slotGeo, slotMat);
      slotMesh.position.set(sc.x, sc.y, -0.02);
      scene.add(slotMesh);
    });

    // Shared Smooth Matte 3D Beveled Rounded-Rect Keycap Geometry
    const padShape = createRoundedRectShape(PAD_W - 0.14, PAD_H - 0.14, PAD_RADIUS);
    const extrudeGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: PAD_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.065,
      bevelSegments: 6,
      curveSegments: 20,
    });
    extrudeGeo.center();

    // Shared flat front face for crisp typography
    const faceGeo = new THREE.PlaneGeometry(PAD_W - 0.14, PAD_H - 0.14);

    // Build 4 Clean Modern 3D Keycap Pads (A, B, C, D)
    const padObjects = INITIAL_PADS.map((pad, idx) => {
      const group = new THREE.Group();
      const slot = SLOT_COORDS[idx];
      group.position.set(slot.x, slot.y, PAD_DEPTH / 2 + 0.065);

      const baseMat = new THREE.MeshStandardMaterial({
        color: pad.idleHex,
        roughness: 0.42,
        metalness: 0.06,
        emissive: new THREE.Color(pad.litHex),
        emissiveIntensity: 0.0,
      });

      const body = new THREE.Mesh(extrudeGeo, baseMat);
      body.userData = { padId: pad.id };
      group.add(body);

      const idleTex = createCleanLetterTexture(pad.label, pad.idleCss);
      const litTex = createCleanLetterTexture(pad.label, pad.litCss);
      const faceMat = new THREE.MeshBasicMaterial({
        map: idleTex,
        transparent: true,
      });
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.z = PAD_DEPTH / 2 + 0.068;
      face.userData = { padId: pad.id };
      group.add(face);

      // Clean soft glow ring around pad when lit (mirrors 2D ring-4)
      const haloMat = new THREE.MeshBasicMaterial({
        color: pad.glowHex,
        transparent: true,
        opacity: 0.0,
      });
      const halo = new THREE.Mesh(
        new THREE.ShapeGeometry(createRoundedRectShape(PAD_W + 0.14, PAD_H + 0.14, PAD_RADIUS + 0.07)),
        haloMat
      );
      halo.position.z = -(PAD_DEPTH / 2 + 0.055);
      group.add(halo);

      scene.add(group);
      return {
        id: pad.id,
        group,
        baseMat,
        faceMat,
        haloMat,
        idleTex,
        litTex,
        idleHex: pad.idleHex,
        litHex: pad.litHex,
      };
    });

    // Pool for Clean Minimalist 3D Ripple Rings & Floating Light Orbs
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);
    const activeFx: BurstEffect[] = [];
    const sparkGeo = new THREE.SphereGeometry(0.055, 14, 14);
    const ringGeo = new THREE.RingGeometry(0.62, 0.68, 48);

    const spawnBurst = (padId: number, colorHex: number, now: number) => {
      const po = padObjects.find((p) => p.id === padId);
      if (!po) return;
      const origin = po.group.position;

      // 1) Crisp, thin expanding light ring
      const rMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.set(origin.x, origin.y, origin.z + 0.2);
      ring.scale.set(1.22, 0.72, 1);
      fxGroup.add(ring);
      activeFx.push({
        kind: 'ring',
        mesh: ring,
        vx: 0,
        vy: 0,
        vz: 0.18,
        birth: now,
        life: 380,
      });

      // 2) 7 clean floating light orbs (soft minimalist pop)
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 1.2 + Math.random() * 0.9;
        const sMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.92,
        });
        const orb = new THREE.Mesh(sparkGeo, sMat);
        orb.position.set(
          origin.x + Math.cos(angle) * 0.42,
          origin.y + Math.sin(angle) * 0.24,
          origin.z + 0.22
        );
        fxGroup.add(orb);
        activeFx.push({
          kind: 'spark',
          mesh: orb,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.65,
          vz: 0.85 + Math.random() * 0.7,
          birth: now,
          life: 440 + Math.random() * 140,
        });
      }
    };

    // Direct 3D Raycasting tap on any keycap pad
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'input' || celebratingRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = padObjects.map((p) => p.group);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && typeof obj.userData?.padId !== 'number') {
          obj = obj.parent;
        }
        const pid = obj?.userData?.padId;
        if (typeof pid === 'number') {
          e.preventDefault();
          handlePadTapRef.current(pid);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 240;
      fitCamera(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();
    const baseZ = PAD_DEPTH / 2 + 0.06;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const tSec = now * 0.001;

      // Process queued 3D bursts
      while (burstQueueRef.current.length > 0) {
        const b = burstQueueRef.current.shift();
        if (b) spawnBurst(b.padId, b.color, now);
      }

      // Subtle camera shake on wrong tap
      if (now < shakeUntilRef.current) {
        const amp = ((shakeUntilRef.current - now) / 420) * 0.14;
        scene.position.x = Math.sin(now * 0.06) * amp;
        scene.position.y = Math.cos(now * 0.07) * amp * 0.6;
      } else {
        scene.position.x = 0;
        scene.position.y = 0;
      }

      const curOrder = slotOrderRef.current;
      const curLit = litIdRef.current;
      const isWin = celebratingRef.current;

      padObjects.forEach((po) => {
        const slotIdx = curOrder.indexOf(po.id);
        const target = SLOT_COORDS[slotIdx >= 0 ? slotIdx : po.id];

        // Smooth glide to target slot
        const dx = target.x - po.group.position.x;
        const dy = target.y - po.group.position.y;
        po.group.position.x += dx * 0.24;
        po.group.position.y += dy * 0.24;

        // Mid-air 3D leap arc + playful tilt when swapping!
        const swapStart = swapAnimStartRef.current[po.id] ?? 0;
        const swapElapsed = now - swapStart;
        let hopZ = 0;
        let tiltY = 0;
        let tiltX = 0;
        if (swapElapsed < 320) {
          const arc = Math.sin((swapElapsed / 320) * Math.PI);
          hopZ = arc * 0.65;
          tiltY = THREE.MathUtils.clamp(dx * 0.35, -0.35, 0.35) * arc;
          tiltX = THREE.MathUtils.clamp(-dy * 0.35, -0.35, 0.35) * arc;
        }

        // Tactile keycap press depth + squish
        const pressStart = pressAnimRef.current[po.id] ?? 0;
        const pressElapsed = now - pressStart;
        let pressZ = 0;
        let scaleXY = 1;
        if (pressElapsed < 200) {
          const p = Math.sin((pressElapsed / 200) * Math.PI);
          pressZ = -p * 0.11;
          scaleXY = 1 - p * 0.045;
        }

        if (isWin) {
          hopZ = Math.abs(Math.sin(tSec * 12 + po.id * 1.1)) * 0.42;
          tiltY = Math.sin(tSec * 8 + po.id) * 0.25;
        }

        po.group.position.z = baseZ + hopZ + pressZ;
        po.group.rotation.set(tiltX, tiltY, 0);
        po.group.scale.set(scaleXY, scaleXY, 1);

        // Lit glow vs crisp dark keycap rest state
        const isLit = curLit === po.id || isWin;
        po.baseMat.color.setHex(isLit ? po.litHex : po.idleHex);
        po.baseMat.emissiveIntensity = isLit ? 0.55 : 0.0;
        po.haloMat.opacity = isLit ? 0.65 : 0.0;

        const desiredMap = isLit ? po.litTex : po.idleTex;
        if (po.faceMat.map !== desiredMap) {
          po.faceMat.map = desiredMap;
          po.faceMat.needsUpdate = true;
        }
      });

      // Update 3D shockwave rings & sparkles
      for (let i = activeFx.length - 1; i >= 0; i--) {
        const fx = activeFx[i];
        const age = now - fx.birth;
        const u = age / fx.life;
        if (u >= 1) {
          fxGroup.remove(fx.mesh);
          (fx.mesh.material as THREE.Material).dispose();
          activeFx.splice(i, 1);
          continue;
        }
        const mat = fx.mesh.material as THREE.MeshBasicMaterial;
        if (fx.kind === 'ring') {
          const grow = 1 + u * 1.35;
          fx.mesh.scale.set(1.25 * grow, 0.78 * grow, 1);
          fx.mesh.position.z += fx.vz * dt;
          mat.opacity = (1 - u) * 0.85;
        } else {
          fx.mesh.position.x += fx.vx * dt;
          fx.mesh.position.y += fx.vy * dt;
          fx.mesh.position.z += fx.vz * dt;
          fx.vz -= 3.8 * dt;
          fx.mesh.rotation.x += 8 * dt;
          fx.mesh.rotation.y += 10 * dt;
          const s = Math.max(0.01, 1 - u);
          fx.mesh.scale.setScalar(s);
          mat.opacity = 1 - u;
        }
      }

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      padObjects.forEach((p) => {
        p.idleTex.dispose();
        p.litTex.dispose();
      });
      activeFx.forEach((fx) => {
        (fx.mesh.material as THREE.Material).dispose();
      });
      extrudeGeo.dispose();
      faceGeo.dispose();
      slotGeo.dispose();
      sparkGeo.dispose();
      ringGeo.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />

      <div className="flex w-full items-center justify-between text-xs font-semibold text-zinc-500">
        <span>
          {t('roundCounter', { current: roundIdx + 1, total: TOTAL_ROUNDS })} ·{' '}
          {phase === 'ready'
            ? t('readyStatus')
            : phase === 'watching'
              ? t('watching')
              : t('yourTurn')}
        </span>
        <span className="rounded-full bg-orange-500 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
          {inputIdx} / {sequence.length}
        </span>
      </div>

      {/* Straight-On Clean 3D Keycap Arena (2x2 layout matching 2D) */}
      <div className="relative mt-4 h-[236px] w-full overflow-hidden rounded-2xl bg-white sm:h-[252px]">
        <div ref={mountRef} className="h-full w-full cursor-pointer" />

        {/* Clean, Bold Ready Popup Overlay */}
        {phase === 'ready' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/85 p-3 backdrop-blur-sm">
            <div className="w-full max-w-[300px] rounded-3xl border border-orange-200 bg-white p-5 text-center shadow-xl shadow-orange-950/10">
              <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-orange-600">
                {t('roundCounter', {
                  current: roundIdx + 1,
                  total: TOTAL_ROUNDS,
                })}
              </span>
              <h2 className="mt-2.5 text-2xl font-black tracking-tight text-zinc-900">
                {t('readyTitle', { count: sequence.length })}
              </h2>
              <p className="mt-1 text-sm font-medium text-zinc-500">
                {t('readyDesc')}
              </p>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleStartWatching();
                }}
                className="mt-4 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 text-base font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600 active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>{t('startButton')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-xs text-zinc-400">
        {t('swapEverySecHint')}
      </p>
    </div>
  );
}
