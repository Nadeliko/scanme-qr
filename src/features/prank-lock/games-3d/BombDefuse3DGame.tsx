'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Scissors } from 'lucide-react';
import * as THREE from 'three';
import { soundEngine } from '../soundEngine';
import type { MinigameProps } from '../types';
import { FullScreenFxCanvas, type ScreenFxState } from './FullScreenFxCanvas';
import {
  addCartoonOutline,
  CARTOON_OUTLINE_COLOR,
  createToonGradient,
} from './toonHelpers';

type WireColor = 'red' | 'blue' | 'green' | 'yellow';

interface WireItem {
  color: WireColor;
  labelEn: string;
  labelTh: string;
  barClass: string;
  hex: string;
  threeHex: number;
}

const ALL_WIRES: WireItem[] = [
  {
    color: 'red',
    labelEn: 'RED',
    labelTh: 'สายแดง',
    barClass: 'bg-red-500',
    hex: '#dc2626',
    threeHex: 0xff4d4f,
  },
  {
    color: 'blue',
    labelEn: 'BLUE',
    labelTh: 'สายน้ำเงิน',
    barClass: 'bg-blue-500',
    hex: '#2563eb',
    threeHex: 0x3b82f6,
  },
  {
    color: 'green',
    labelEn: 'GREEN',
    labelTh: 'สายเขียว',
    barClass: 'bg-emerald-500',
    hex: '#059669',
    threeHex: 0x10b981,
  },
  {
    color: 'yellow',
    labelEn: 'YELLOW',
    labelTh: 'สายเหลือง',
    barClass: 'bg-amber-400',
    hex: '#d97706',
    threeHex: 0xfbbf24,
  },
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
  const lyingInk = others[Math.floor(Math.random() * others.length)].hex;
  const riddleType = Math.floor(Math.random() * 7);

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

  if (riddleType === 2) {
    if (safeIndex < 3) {
      const anchorPosFromRight = 4 - (safeIndex + 1);
      const ordEn = ['1st', '2nd', '3rd'][anchorPosFromRight - 1];
      return {
        wires,
        safeIndex,
        inkHex: lyingInk,
        clueEn: `Count to the ${ordEn} wire from the RIGHT, then cut the wire immediately to its LEFT.`,
        clueTh: `นับจากขวาไปซ้ายให้เจอเส้นที่ ${anchorPosFromRight} แล้วตัดเส้นที่อยู่ติดทางซ้ายของมัน`,
      };
    }
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `Count to the 2nd wire from the RIGHT, then cut the wire immediately to its RIGHT.`,
      clueTh: `นับจากขวาไปซ้ายให้เจอเส้นที่ 2 แล้วตัดเส้นที่อยู่ติดทางขวาของมัน`,
    };
  }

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

  if (riddleType === 4) {
    return {
      wires,
      safeIndex,
      inkHex: lyingInk,
      clueEn: `It is NOT true that you should NOT cut ${safeWire.labelEn}.`,
      clueTh: `ไม่ใช่ว่าห้ามตัด${safeWire.labelTh} และอย่าได้ไม่ตัด${safeWire.labelTh}เด็ดขาด`,
    };
  }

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
const OUTLINE_COLOR = CARTOON_OUTLINE_COLOR;

interface ReactionState {
  type: 'idle' | 'happy' | 'boom' | 'victory';
  start: number;
  until: number;
}

/**
 * Cute 3D Cartoon Bomb Defuse (Approach 1: Clean Toon Cel-Shading + Ink Outlines + Connected Plug Dock).
 * Preserves the original 2D BombDefuseGame untouched.
 */
export function BombDefuse3DGame({ onWin, onFail }: MinigameProps) {
  const t = useTranslations('prank.games.bombDefuse');
  const locale = useLocale();
  const isThai = locale === 'th';

  const [cleared, setCleared] = useState(0);
  const [round, setRound] = useState<BombRound>(() => createEvilBombRound());
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [attempt, setAttempt] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isCelebratingWin, setIsCelebratingWin] = useState(false);
  const [screenFx, setScreenFx] = useState<ScreenFxState | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const timeLeftRef = useRef(TIME_LIMIT);
  const hoveredIdxRef = useRef<number | null>(null);
  const isCelebratingWinRef = useRef(false);
  const reactionRef = useRef<ReactionState>({ type: 'idle', start: 0, until: 0 });
  const fxTimersRef = useRef<number[]>([]);
  const wireMeshesRef = useRef<THREE.Mesh[]>([]);
  const bombSocketMeshesRef = useRef<THREE.Mesh[]>([]);
  const frontSocketMeshesRef = useRef<THREE.Mesh[]>([]);
  const cutAnimRef = useRef<{ idx: number; start: number } | null>(null);
  const handleCutRef = useRef<(idx: number) => void>(() => {});

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    hoveredIdxRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    isCelebratingWinRef.current = isCelebratingWin;
  }, [isCelebratingWin]);

  useEffect(() => {
    return () => {
      fxTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Countdown timer (paused during final victory celebration)
  useEffect(() => {
    if (isCelebratingWin) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const left = Math.max(0, TIME_LIMIT - (performance.now() - start) / 1000);
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        soundEngine.playFailBuzz();
        const now = performance.now();
        reactionRef.current = { type: 'boom', start: now, until: now + 980 };
        const boomFxId = window.setTimeout(() => {
          setScreenFx({ type: 'explode', id: performance.now() });
        }, 420);
        fxTimersRef.current.push(boomFxId);
        setCleared(0);
        setRound(createEvilBombRound());
        setTimeLeft(TIME_LIMIT);
        setAttempt((a) => a + 1);
        onFail(t('boomTimeout'));
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [attempt, cleared, isCelebratingWin, onFail, t]);

  const handleCut = useCallback(
    (idx: number) => {
      if (isCelebratingWinRef.current) return;
      const now = performance.now();
      cutAnimRef.current = { idx, start: now };
      if (idx === round.safeIndex) {
        const next = cleared + 1;
        soundEngine.playTick(560 + next * 80);
        setScreenFx({ type: 'celebrate', id: now });

        if (next >= TOTAL_ROUNDS) {
          isCelebratingWinRef.current = true;
          setIsCelebratingWin(true);
          soundEngine.playSuccessStep();
          reactionRef.current = { type: 'victory', start: now, until: now + 1150 };
          const winTimer = window.setTimeout(() => {
            onWin();
          }, 1150);
          fxTimersRef.current.push(winTimer);
          return;
        }

        reactionRef.current = { type: 'happy', start: now, until: now + 520 };
        setCleared(next);
        setRound(createEvilBombRound());
        setTimeLeft(TIME_LIMIT);
        return;
      }

      soundEngine.playFailBuzz();
      reactionRef.current = { type: 'boom', start: now, until: now + 980 };
      const boomFxId = window.setTimeout(() => {
        setScreenFx({ type: 'explode', id: performance.now() });
      }, 420);
      fxTimersRef.current.push(boomFxId);
      setCleared(0);
      setRound(createEvilBombRound());
      setTimeLeft(TIME_LIMIT);
      setAttempt((a) => a + 1);
      onFail(t('wrongWire'));
    },
    [cleared, onFail, onWin, round.safeIndex, t]
  );

  useEffect(() => {
    handleCutRef.current = handleCut;
  }, [handleCut]);

  // Sync 3D wire & socket colors on every round
  useEffect(() => {
    round.wires.forEach((w, idx) => {
      const mesh = wireMeshesRef.current[idx];
      if (mesh && mesh.material instanceof THREE.MeshToonMaterial) {
        mesh.material.color.setHex(w.threeHex);
      }
      const bSock = bombSocketMeshesRef.current[idx];
      if (bSock && bSock.material instanceof THREE.MeshToonMaterial) {
        bSock.material.color.setHex(w.threeHex);
      }
      const fSock = frontSocketMeshesRef.current[idx];
      if (fSock && fSock.material instanceof THREE.MeshToonMaterial) {
        fSock.material.color.setHex(w.threeHex);
      }
    });
  }, [round]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 180;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff7ed);

    const camera = new THREE.PerspectiveCamera(aspect < 1.45 ? 43 : 36, aspect, 0.1, 30);
    camera.position.set(0, 1.38, aspect < 1.45 ? 3.85 : 3.45);
    camera.lookAt(0, 0.50, 0.18);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const gradMap = createToonGradient();

    // Clean bright cartoon lighting (no muddy shadows)
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    keyLight.position.set(2.2, 4.5, 3.5);
    scene.add(keyLight);

    // Warm cream pedestal stage
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.56, 0.14, 40),
      new THREE.MeshToonMaterial({ color: 0xfde6cd, gradientMap: gradMap })
    );
    stage.position.set(0, -0.07, 0.15);
    scene.add(stage);

    // ---------------- CUTE CARTOON BOMB CHARACTER ----------------
    const bombGroup = new THREE.Group();
    bombGroup.position.set(0, 0.0, -0.20);
    scene.add(bombGroup);

    // Chubby bright tangerine orange body with crisp cartoon outline
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 32, 32),
      new THREE.MeshToonMaterial({ color: 0xff7a1a, gradientMap: gradMap })
    );
    body.position.set(0, 0.56, 0);
    body.scale.set(1.06, 0.96, 1.0);
    addCartoonOutline(body, 1.055);
    bombGroup.add(body);

    // Matte charcoal top cap collar
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 0.12, 24),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    cap.position.set(0, 1.02, 0);
    addCartoonOutline(cap, 1.08);
    bombGroup.add(cap);

    // Curved braided cream fuse
    const fuseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.08, 0),
      new THREE.Vector3(0.04, 1.21, 0.02),
      new THREE.Vector3(0.14, 1.27, 0.05),
    ]);
    const fuse = new THREE.Mesh(
      new THREE.TubeGeometry(fuseCurve, 12, 0.032, 10, false),
      new THREE.MeshToonMaterial({ color: 0xfef08a, gradientMap: gradMap })
    );
    addCartoonOutline(fuse, 1.12);
    bombGroup.add(fuse);

    // Cute cartoon star spark on fuse tip
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb300 });
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), sparkMat);
    spark.position.set(0.15, 1.28, 0.05);
    bombGroup.add(spark);

    // Big glossy cartoon eyes (with blinkable group!)
    const eyesGroup = new THREE.Group();
    eyesGroup.position.set(0, 0.64, 0.41);
    bombGroup.add(eyesGroup);

    const makeEye = (x: number) => {
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(x, 0, 0);

      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      sclera.scale.set(1.0, 1.15, 0.55);
      addCartoonOutline(sclera, 1.08);
      eyeWrap.add(sclera);

      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x18181b })
      );
      pupil.position.set(x > 0 ? -0.012 : 0.012, -0.005, 0.055);
      pupil.scale.set(1, 1.1, 0.5);
      eyeWrap.add(pupil);

      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(x > 0 ? 0.015 : 0.035, 0.035, 0.082);
      eyeWrap.add(glint);

      return eyeWrap;
    };

    eyesGroup.add(makeEye(-0.155));
    eyesGroup.add(makeEye(0.155));

    // Rosy pink cartoon cheeks
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    [-0.27, 0.27].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), cheekMat);
      cheek.position.set(cx, 0.51, 0.39);
      cheek.scale.set(1.2, 0.75, 0.5);
      bombGroup.add(cheek);
    });

    // Cute cheeky smile mouth
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.02, 10, 20, Math.PI),
      new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR })
    );
    mouth.position.set(0, 0.50, 0.44);
    mouth.rotation.z = Math.PI;
    bombGroup.add(mouth);

    // Tiny cute stubby feet planted firmly on pedestal (y=0)
    [-0.2, 0.2].forEach((fx) => {
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 18, 18),
        new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
      );
      foot.position.set(fx, 0.08, 0.06);
      foot.scale.set(1.0, 0.72, 1.35);
      addCartoonOutline(foot, 1.08);
      bombGroup.add(foot);
    });

    // Tiny cute waving side hands
    const leftArm = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    leftArm.position.set(-0.51, 0.52, 0.05);
    addCartoonOutline(leftArm, 1.09);
    bombGroup.add(leftArm);

    const rightArm = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradMap })
    );
    rightArm.position.set(0.51, 0.52, 0.05);
    addCartoonOutline(rightArm, 1.09);
    bombGroup.add(rightArm);

    // ---------------- 4 CLEAN COLORED WIRES (NO BLACK BOX) ----------------
    const wireXSlots = [-0.48, -0.16, 0.16, 0.48];

    const wireMeshes: THREE.Mesh[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const bombSockets: THREE.Mesh[] = [];
    const frontSockets: THREE.Mesh[] = [];

    wireXSlots.forEach((wx, idx) => {
      const wireColor = round.wires[idx]?.threeHex ?? 0xff4d4f;

      // Cute colored plug collar directly on the front lower curve of the bomb
      const bSock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.064, 0.07, 18),
        new THREE.MeshToonMaterial({ color: wireColor, gradientMap: gradMap })
      );
      bSock.rotation.x = Math.PI / 2.3;
      bSock.position.set(wx * 0.62, 0.24, 0.18);
      scene.add(bSock);
      bombSockets.push(bSock);

      // Front terminal plug socket planted on the stage
      const fSock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.108, 0.09, 20),
        new THREE.MeshToonMaterial({ color: wireColor, gradientMap: gradMap })
      );
      fSock.position.set(wx, 0.045, 0.88);
      fSock.userData = { wireIndex: idx };
      scene.add(fSock);
      frontSockets.push(fSock);

      // Smooth arched wire plugging directly from bomb belly -> front socket (clean, zero black offset)
      const startPt = new THREE.Vector3(wx * 0.62, 0.24, 0.19);
      const mid1 = new THREE.Vector3(wx * 0.82, 0.27, 0.45);
      const mid2 = new THREE.Vector3(wx * 0.96, 0.19, 0.68);
      const endPt = new THREE.Vector3(wx, 0.06, 0.88);
      const curve = new THREE.CatmullRomCurve3([startPt, mid1, mid2, endPt]);

      const wireMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.050, 14, false),
        new THREE.MeshToonMaterial({
          color: wireColor,
          gradientMap: gradMap,
          emissive: new THREE.Color(wireColor),
          emissiveIntensity: 0.0,
        })
      );
      wireMesh.userData = { wireIndex: idx };
      scene.add(wireMesh);
      wireMeshes.push(wireMesh);

      // Generous invisible hit tube for mobile tap
      const hitMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.13, 8, false),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { wireIndex: idx };
      scene.add(hitMesh);
      hitMeshes.push(hitMesh);
    });

    // ---------------- CUTE 3D CARTOON EXPLOSION PUFFS ----------------
    const boomGroup = new THREE.Group();
    boomGroup.visible = false;
    boomGroup.position.set(0, 0.55, -0.15);
    scene.add(boomGroup);

    const boomPuffs: { mesh: THREE.Mesh; dir: THREE.Vector3 }[] = [];
    const puffColors = [0xff5722, 0xff9800, 0xffeb3b, 0xffffff];
    for (let i = 0; i < 12; i++) {
      const puffMat = new THREE.MeshBasicMaterial({
        color: puffColors[i % puffColors.length],
        transparent: true,
        opacity: 1,
      });
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(i % 3 === 0 ? 0.28 : 0.20, 16, 16),
        puffMat
      );
      addCartoonOutline(puff, 1.07);
      const angle = (i / 12) * Math.PI * 2;
      const elev = (i % 3) * 0.35 + 0.15;
      const dir = new THREE.Vector3(
        Math.cos(angle) * 0.9,
        elev,
        Math.sin(angle) * 0.65
      );
      boomGroup.add(puff);
      boomPuffs.push({ mesh: puff, dir });
    }

    wireMeshesRef.current = wireMeshes;
    bombSocketMeshesRef.current = bombSockets;
    frontSocketMeshesRef.current = frontSockets;

    // Raycaster for tapping wires directly in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const pickWire = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([...hitMeshes, ...frontSockets], false);
      if (hits.length > 0 && typeof hits[0].object.userData?.wireIndex === 'number') {
        return hits[0].object.userData.wireIndex as number;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const idx = pickWire(e.clientX, e.clientY);
      if (idx !== null) {
        e.preventDefault();
        handleCutRef.current(idx);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const idx = pickWire(e.clientX, e.clientY);
      setHoveredIdx(idx);
      renderer.domElement.style.cursor = idx !== null ? 'pointer' : 'default';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 180;
      const a = w / h;
      camera.fov = a < 1.45 ? 43 : 36;
      camera.position.z = a < 1.45 ? 3.85 : 3.45;
      camera.aspect = a;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let rafId = 0;
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const tSec = now * 0.001;
      const left = timeLeftRef.current;
      const urgency = left <= 3.0 ? (3.0 - left) / 3.0 : 0;

      // Cute squash & stretch idle bounce
      let sx = 1 + Math.sin(tSec * 4.5) * 0.035;
      let sy = 1 - Math.sin(tSec * 4.5) * 0.035;
      let sz = sx;
      let posX = 0;
      let posY = 0.0;
      let rotY = Math.sin(tSec * 1.8) * 0.14;

      // Cute eye blink every ~3.2s
      const blinkCycle = tSec % 3.2;
      const eyeScaleY = blinkCycle > 3.05 ? 0.12 : urgency > 0.4 ? 0.82 : 1.0;
      eyesGroup.scale.y = eyeScaleY;

      // Waving arms
      leftArm.position.y = 0.52 + Math.sin(tSec * 5.0) * 0.04;
      rightArm.position.y = 0.52 - Math.sin(tSec * 5.0) * 0.04;

      if (urgency > 0) {
        posX = Math.sin(tSec * 52) * urgency * 0.06;
        sx += urgency * 0.13;
        sy += urgency * 0.11;
        sz += urgency * 0.13;
      }

      const react = reactionRef.current;
      let isExploding = false;
      if (now < react.until) {
        const totalReact = Math.max(1, react.until - react.start);
        const elapsedReact = Math.min(1, (now - react.start) / totalReact);

        if (react.type === 'happy' || react.type === 'victory') {
          const bounceCount = react.type === 'victory' ? 3 : 1;
          posY += Math.abs(Math.sin(elapsedReact * Math.PI * bounceCount)) * 0.30;
          rotY += elapsedReact * Math.PI * 2 * bounceCount;
          leftArm.position.y = 0.68 + Math.sin(tSec * 18) * 0.08;
          rightArm.position.y = 0.68 - Math.sin(tSec * 18) * 0.08;
        } else if (react.type === 'boom') {
          // Phase 1 (0 -> 0.43): Swell up dramatically & shake hard before exploding!
          if (elapsedReact < 0.43) {
            const swellP = elapsedReact / 0.43;
            const swell = 1.0 + swellP * 0.55;
            sx = swell;
            sy = swell * 0.94;
            sz = swell;
            posX = Math.sin(tSec * 95) * swellP * 0.11;
            body.material.color.setHex(
              Math.sin(tSec * 40) > 0 ? 0xff3b30 : 0xff7a1a
            );
          } else {
            // Phase 2 (0.43 -> 1.0): BOOM! Cartoon puffs burst outward + camera shake
            isExploding = true;
            const burstP = (elapsedReact - 0.43) / 0.57;
            boomGroup.visible = true;
            boomPuffs.forEach(({ mesh, dir }) => {
              const dist = burstP * 1.45;
              mesh.position.set(dir.x * dist, dir.y * dist, dir.z * dist);
              const s = Math.max(0.1, 1.2 - burstP * 0.65);
              mesh.scale.setScalar(s);
              if (mesh.material instanceof THREE.MeshBasicMaterial) {
                mesh.material.opacity = Math.max(0, 1 - burstP);
              }
            });
            camera.position.x = Math.sin(tSec * 95) * (1 - burstP) * 0.16;
          }
        }
      } else {
        body.material.color.setHex(0xff7a1a);
      }

      if (!isExploding) {
        boomGroup.visible = false;
        bombGroup.visible = true;
        camera.position.x = 0;
      } else {
        bombGroup.visible = false;
      }

      bombGroup.position.set(posX, posY, -0.20);
      bombGroup.scale.set(sx, sy, sz);
      bombGroup.rotation.y = rotY;

      // Spark flicker
      spark.rotation.x = tSec * 7;
      spark.rotation.y = tSec * 9;
      spark.scale.setScalar(0.8 + Math.sin(tSec * 28) * 0.3 + urgency * 0.45);
      sparkMat.color.setHex(urgency > 0.35 && Math.sin(tSec * 30) > 0 ? 0xff3b30 : 0xffb300);

      // Wire selection glow + cut pulse
      const cut = cutAnimRef.current;
      const hIdx = hoveredIdxRef.current;
      wireMeshes.forEach((m, i) => {
        const isJustCut = cut && cut.idx === i && now - cut.start < 420;
        const isHovered = hIdx === i;
        const mat = m.material;
        if (mat instanceof THREE.MeshToonMaterial) {
          if (isJustCut) {
            const p = (now - cut.start) / 420;
            mat.emissive.setHex(0xffffff);
            mat.emissiveIntensity = (1 - p) * 1.25;
            const s = 1.14 - p * 0.14;
            m.scale.set(s, s, s);
          } else if (isHovered) {
            mat.emissive.setHex(0xffffff);
            mat.emissiveIntensity = 0.45;
            m.scale.set(1.06, 1.06, 1.06);
          } else {
            mat.emissiveIntensity = 0.0;
            m.scale.set(1, 1, 1);
          }
        }
      });

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center select-none touch-none">
      <FullScreenFxCanvas fx={screenFx} />
      {/* Header: Round + Timer */}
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

      {/* Evil Riddle Card */}
      <div className="mt-2 w-full rounded-2xl border-2 border-zinc-900 bg-zinc-50 px-3 py-2.5 text-center">
        <p
          className="text-xs font-black leading-snug sm:text-sm"
          style={{ color: round.inkHex }}
        >
          {isThai ? round.clueTh : round.clueEn}
        </p>
      </div>

      {/* Interactive Cute Toon 3D Bomb Viewport (responsive height for zero-scroll mobile fit) */}
      <div className="relative mt-2 h-[175px] w-full overflow-hidden rounded-2xl border border-orange-200/80 bg-orange-50 shadow-inner sm:h-[205px]">
        <div ref={mountRef} className="h-full w-full" />
      </div>

      {/* Quick-Tap Color Wire Buttons */}
      <div className="mt-2 grid w-full grid-cols-4 gap-2">
        {round.wires.map((w, idx) => (
          <button
            key={`${attempt}-${cleared}-${w.color}`}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCut(idx);
            }}
            className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 shadow-sm transition active:scale-95 ${
              hoveredIdx === idx
                ? 'border-zinc-900 bg-orange-50'
                : 'border-zinc-200 bg-white hover:border-zinc-900'
            }`}
          >
            <div className="flex items-center gap-1">
              <span className={`h-2.5 w-2.5 rounded-full ${w.barClass}`} />
              <Scissors className="h-3 w-3 text-zinc-500" />
            </div>
            <span className="mt-0.5 text-[10px] font-extrabold text-zinc-800">
              {isThai ? w.labelTh : w.labelEn}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
