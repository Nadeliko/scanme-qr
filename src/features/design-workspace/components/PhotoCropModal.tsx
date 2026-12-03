'use client';

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { useTranslations } from 'next-intl';
import {
  Check,
  Move,
  RotateCcw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildShapeSvgPath,
  getPhotoFrameAspectRatio,
  PHOTO_FRAME_SHAPES,
} from '../photoFrames';
import type {
  PhotoCropAspect,
  PhotoFrameShape,
  PhotoFrameState,
} from '../types';

interface PhotoCropModalProps {
  isOpen: boolean;
  photoSrc: string;
  initialState: PhotoFrameState;
  onCancel: () => void;
  onApply: (nextState: PhotoFrameState, nextPhotoSrc?: string) => void;
}

const ASPECT_OPTIONS: PhotoCropAspect[] = ['auto', '1:1', '4:3', '3:4', '16:9'];

export function PhotoCropModal({
  isOpen,
  photoSrc,
  initialState,
  onCancel,
  onApply,
}: PhotoCropModalProps) {
  const t = useTranslations('workspace');
  const [src, setSrc] = useState(photoSrc);
  const [state, setState] = useState<PhotoFrameState>(initialState);
  const [natSize, setNatSize] = useState({ w: 800, h: 800 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 340, h: 340 });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
  });

  // Sync incoming props whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSrc(photoSrc);
    setState(initialState);
  }, [isOpen, photoSrc, initialState]);

  // Measure dark crop stage responsively
  useEffect(() => {
    if (!isOpen) return;
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      setStageSize({
        w: Math.max(240, el.clientWidth),
        h: Math.max(240, el.clientHeight),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Two-finger pinch-to-zoom on mobile touchscreens
  useEffect(() => {
    if (!isOpen) return;
    const el = stageRef.current;
    if (!el) return;
    let lastDist = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const [a, b] = [e.touches[0], e.touches[1]];
        lastDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && lastDist > 0) {
        e.preventDefault();
        const [a, b] = [e.touches[0], e.touches[1]];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        const factor = dist / lastDist;
        lastDist = dist;
        setState((prev) => ({
          ...prev,
          zoom: Math.max(1, Math.min(3, +(prev.zoom * factor).toFixed(3))),
        }));
      }
    };

    const onTouchEnd = () => {
      lastDist = 0;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Compute exact crop frame box centered inside stage (matches photoFrames.ts 1:1!)
  const ratio = getPhotoFrameAspectRatio(
    state.shape,
    state.aspect,
    natSize.w,
    natSize.h
  );
  const pad = 28;
  const maxBoxW = Math.max(160, stageSize.w - pad * 2);
  const maxBoxH = Math.max(160, stageSize.h - pad * 2);
  let frameW = maxBoxW;
  let frameH = frameW / ratio;
  if (frameH > maxBoxH) {
    frameH = maxBoxH;
    frameW = frameH * ratio;
  }

  const frameLeft = (stageSize.w - frameW) / 2;
  const frameTop = (stageSize.h - frameH) / 2;

  const zoom = Math.max(1, Math.min(3, state.zoom || 1));
  const coverScale = Math.max(frameW / natSize.w, frameH / natSize.h) * zoom;
  const drawW = natSize.w * coverScale;
  const drawH = natSize.h * coverScale;
  const maxPanX = Math.max(0, (drawW - frameW) / 2);
  const maxPanY = Math.max(0, (drawH - frameH) / 2);

  const offsetX = (state.panX / 100) * maxPanX;
  const offsetY = (state.panY / 100) * maxPanY;

  const imgLeft = stageSize.w / 2 - drawW / 2 + offsetX;
  const imgTop = stageSize.h / 2 - drawH / 2 + offsetY;

  const shapePath = buildShapeSvgPath(state.shape, frameW, frameH);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: state.panX,
      startPanY: state.panY,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) {
      return;
    }
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    setState((prev) => {
      const nextPanX =
        maxPanX > 0.5
          ? Math.max(
              -100,
              Math.min(100, Math.round(dragRef.current.startPanX + (dx / maxPanX) * 100))
            )
          : 0;
      const nextPanY =
        maxPanY > 0.5
          ? Math.max(
              -100,
              Math.min(100, Math.round(dragRef.current.startPanY + (dy / maxPanY) * 100))
            )
          : 0;
      return { ...prev, panX: nextPanX, panY: nextPanY };
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    setState((prev) => ({
      ...prev,
      zoom: Math.max(1, Math.min(3, +(prev.zoom + step).toFixed(2))),
    }));
  };

  const handleReplacePhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSrc(reader.result);
        setState((prev) => ({ ...prev, zoom: 1, panX: 0, panY: 0 }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-900/45 p-0 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t('cropModal.title')}
    >
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white text-zinc-900 shadow-2xl sm:h-[88dvh] sm:max-h-[760px] sm:max-w-xl sm:rounded-3xl sm:border sm:border-orange-100/90">
        {/* Top Clean White Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-100 bg-white px-4">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
            <span>{t('saveModal.cancel')}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold tracking-tight text-zinc-900">
              {t('cropModal.title')}
            </span>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  aspect: 'auto',
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                }))
              }
              title={t('properties.resetCrop')}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onApply(state, src !== photoSrc ? src : undefined)}
            className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-4 py-1.5 text-xs font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{t('cropModal.apply')}</span>
          </button>
        </header>

        {/* Interactive Light Studio Photo Stage (Drag to Pan + Pinch/Wheel to Zoom!) */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`relative min-h-0 flex-1 select-none overflow-hidden bg-zinc-100 touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Live Photo Layer */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Crop preview"
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth && img.naturalHeight) {
                setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
              }
            }}
            style={{
              position: 'absolute',
              left: imgLeft,
              top: imgTop,
              width: drawW,
              height: drawH,
              maxWidth: 'none',
            }}
            className="pointer-events-none select-none"
          />

          {/* Camera-Style Dimmed Outside Overlay + Rule-of-Thirds Grid + Corner L-Brackets */}
          <svg
            width={stageSize.w}
            height={stageSize.h}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <mask id="qreating-crop-cutout">
                <rect width={stageSize.w} height={stageSize.h} fill="white" />
                <g transform={`translate(${frameLeft}, ${frameTop})`}>
                  <path d={shapePath} fill="black" />
                </g>
              </mask>
              <clipPath id="qreating-crop-grid-clip">
                <g transform={`translate(${frameLeft}, ${frameTop})`}>
                  <path d={shapePath} />
                </g>
              </clipPath>
            </defs>

            {/* Frosted light veil outside crop frame */}
            <rect
              width={stageSize.w}
              height={stageSize.h}
              fill="rgba(255, 255, 255, 0.72)"
              mask="url(#qreating-crop-cutout)"
            />

            {/* Rule-of-Thirds 3x3 Grid inside frame */}
            <g
              clipPath="url(#qreating-crop-grid-clip)"
              stroke="rgba(24, 24, 27, 0.22)"
              strokeWidth="1"
            >
              <line
                x1={frameLeft + frameW / 3}
                y1={frameTop}
                x2={frameLeft + frameW / 3}
                y2={frameTop + frameH}
              />
              <line
                x1={frameLeft + (frameW * 2) / 3}
                y1={frameTop}
                x2={frameLeft + (frameW * 2) / 3}
                y2={frameTop + frameH}
              />
              <line
                x1={frameLeft}
                y1={frameTop + frameH / 3}
                x2={frameLeft + frameW}
                y2={frameTop + frameH / 3}
              />
              <line
                x1={frameLeft}
                y1={frameTop + (frameH * 2) / 3}
                x2={frameLeft + frameW}
                y2={frameTop + (frameH * 2) / 3}
              />
            </g>

            {/* Crisp orange-tinted silhouette border */}
            <g transform={`translate(${frameLeft}, ${frameTop})`}>
              <path
                d={shapePath}
                fill="none"
                stroke="#f97316"
                strokeWidth="2"
              />
            </g>

            {/* Classic Camera Corner L-Brackets for rect/rounded crops */}
            {(state.shape === 'none' || state.shape === 'rounded') && (
              <g
                stroke="#f97316"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              >
                {/* Top-Left */}
                <path
                  d={`M${frameLeft} ${frameTop + 20} V${frameTop} H${frameLeft + 20}`}
                />
                {/* Top-Right */}
                <path
                  d={`M${frameLeft + frameW - 20} ${frameTop} H${frameLeft + frameW} V${frameTop + 20}`}
                />
                {/* Bottom-Left */}
                <path
                  d={`M${frameLeft} ${frameTop + frameH - 20} V${frameTop + frameH} H${frameLeft + 20}`}
                />
                {/* Bottom-Right */}
                <path
                  d={`M${frameLeft + frameW - 20} ${frameTop + frameH} H${frameLeft + frameW} V${frameTop + frameH - 20}`}
                />
              </g>
            )}
          </svg>

          {/* Subtle drag hint pill */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm backdrop-blur-sm">
            <Move className="h-3 w-3 text-orange-500" />
            <span>{t('cropModal.dragHint')}</span>
          </div>
        </div>

        {/* Bottom Clean White Control Dock (Zoom + Aspect + Frame Shapes + Replace Photo) */}
        <div className="shrink-0 space-y-3 border-t border-zinc-100 bg-white px-4 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Zoom Slider Row */}
          <div className="flex items-center gap-3">
            <ZoomOut className="h-4 w-4 shrink-0 text-zinc-500" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  zoom: Number(e.target.value),
                }))
              }
              className="w-full accent-orange-500"
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-zinc-500" />
            <span className="w-11 text-right font-mono text-xs font-bold text-zinc-700">
              {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Aspect Ratio Pills (visible for Free/Rounded rectangle crop) */}
          {(state.shape === 'none' || state.shape === 'rounded') && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {ASPECT_OPTIONS.map((aspect) => (
                <button
                  key={aspect}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, aspect }))}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    state.aspect === aspect
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                >
                  {aspect === 'auto' ? t('properties.aspectAuto') : aspect}
                </button>
              ))}
            </div>
          )}

          {/* Frame Shape Strip + Replace Photo */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-bold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700">
              <Upload className="h-3.5 w-3.5 text-orange-500" />
              <span>{t('properties.replacePhoto')}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleReplacePhoto}
                className="hidden"
              />
            </label>

            <div className="h-6 w-px shrink-0 bg-zinc-200" />

            {(
              [
                'none',
                ...PHOTO_FRAME_SHAPES.map((s) => s.id),
              ] as PhotoFrameShape[]
            ).map((shapeId) => {
              const active = state.shape === shapeId;
              const sw = shapeId === 'pill' ? 28 : shapeId === 'arch' ? 20 : 24;
              const sh = shapeId === 'pill' ? 16 : shapeId === 'arch' ? 26 : 24;
              const d = buildShapeSvgPath(shapeId, sw, sh);
              const label = t(`elements.photoFrames.${shapeId}`);
              return (
                <button
                  key={shapeId}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={active}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      shape: shapeId,
                    }))
                  }
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                    active
                      ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-orange-300 hover:bg-orange-50/50'
                  }`}
                >
                  <svg
                    width={sw}
                    height={sh}
                    viewBox={`-2 -2 ${sw + 4} ${sh + 4}`}
                    aria-hidden="true"
                  >
                    <path
                      d={d}
                      fill={
                        active
                          ? 'rgba(255,255,255,0.28)'
                          : 'rgba(249,115,22,0.08)'
                      }
                      stroke={active ? '#ffffff' : '#52525b'}
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
