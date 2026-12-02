'use client';

import type * as fabric from 'fabric';

const SNAP_THRESHOLD = 6;
const GUIDE_COLOR = '#f97316';

export interface ActiveSnapGuides {
  vertical: number[];
  horizontal: number[];
}

export interface ActiveRotationGuide {
  angle: number;
  displayAngle: number;
  snapped: boolean;
  centerX: number;
  centerY: number;
}

const ROTATION_SNAP_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315, 360];
const ROTATION_SNAP_THRESHOLD = 4;

/**
 * Snaps rotating objects cleanly to cardinal & 45° angles (0°, 45°, 90°, ..., 315°)
 * within a 4° threshold and returns live angle + center coordinates for the overlay.
 */
export function computeAndApplyRotationSnap(
  rotatingObj: fabric.FabricObject
): ActiveRotationGuide {
  const raw = ((rotatingObj.angle ?? 0) % 360 + 360) % 360;
  let finalAngle = raw;
  let snapped = false;

  for (const target of ROTATION_SNAP_ANGLES) {
    if (Math.abs(raw - target) <= ROTATION_SNAP_THRESHOLD) {
      finalAngle = target === 360 ? 0 : target;
      snapped = true;
      break;
    }
  }

  if (snapped) {
    rotatingObj.set('angle', finalAngle);
    rotatingObj.setCoords();
  }

  // Format display angle cleanly in Canva style (-179° .. 180°)
  const rounded = Math.round(finalAngle) % 360;
  const displayAngle = rounded > 180 ? rounded - 360 : rounded;
  const center = rotatingObj.getCenterPoint();

  return {
    angle: finalAngle,
    displayAngle,
    snapped,
    centerX: center.x,
    centerY: center.y,
  };
}

/**
 * Draws Canva-style smart rotation axis lines (when snapped) + live angle degree badge (°).
 */
export function drawRotationGuideOverlay(
  canvas: fabric.Canvas,
  guide: ActiveRotationGuide | null
): void {
  if (!guide) return;
  const ctx = canvas.getContext();
  if (!ctx) return;

  const vpt = canvas.viewportTransform;
  const zoom = vpt ? vpt[0] : 1;
  const panX = vpt ? vpt[4] : 0;
  const panY = vpt ? vpt[5] : 0;

  const vx = guide.centerX * zoom + panX;
  const vy = guide.centerY * zoom + panY;

  ctx.save();

  // Draw crisp smart rotation axis lines through object center when snapped to 0°/45°/90°/...
  if (guide.snapped) {
    const diag = Math.hypot(canvas.getWidth(), canvas.getHeight());
    const rad = (guide.angle * Math.PI) / 180;
    const radPerp = rad + Math.PI / 2;

    ctx.strokeStyle = GUIDE_COLOR;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);

    // Primary axis
    ctx.beginPath();
    ctx.moveTo(vx - Math.cos(rad) * diag, vy - Math.sin(rad) * diag);
    ctx.lineTo(vx + Math.cos(rad) * diag, vy + Math.sin(rad) * diag);
    ctx.stroke();

    // Perpendicular axis
    ctx.beginPath();
    ctx.moveTo(vx - Math.cos(radPerp) * diag, vy - Math.sin(radPerp) * diag);
    ctx.lineTo(vx + Math.cos(radPerp) * diag, vy + Math.sin(radPerp) * diag);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Live floating degree pill badge (e.g., "0°", "45°", "-90°")
  const label = `${guide.displayAngle}°`;
  ctx.font = '700 12px Inter, Prompt, sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = Math.max(44, textW + 18);
  const pillH = 26;
  const bx = Math.round(vx - pillW / 2);
  const by = Math.round(vy - pillH / 2);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = guide.snapped ? GUIDE_COLOR : '#18181b';
  ctx.beginPath();
  ctx.roundRect(bx, by, pillW, pillH, 13);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, vx, vy + 0.5);

  ctx.restore();
}

/**
 * Computes Canva/Figma-style smart alignment snaps against:
 * 1) Canvas center (horizontal & vertical)
 * 2) Edges (left, right, top, bottom) and centers of all other visible objects
 * Snaps the moving object within `6px` and returns crisp `#F97316` guide coordinates
 * in scene space for rendering in `after:render`.
 */
export function computeAndApplySnapGuides(
  canvas: fabric.Canvas,
  movingObj: fabric.FabricObject
): ActiveSnapGuides {
  const verticalTargets: number[] = [canvas.getWidth() / 2];
  const horizontalTargets: number[] = [canvas.getHeight() / 2];

  const others = canvas.getObjects().filter((o) => o !== movingObj && o.visible);
  for (const other of others) {
    other.setCoords();
    const b = other.getBoundingRect();
    const vpt = canvas.viewportTransform;
    const zoom = vpt ? vpt[0] : 1;
    const panX = vpt ? vpt[4] : 0;
    const panY = vpt ? vpt[5] : 0;

    // Convert viewport bounding rect to scene coordinates
    const left = (b.left - panX) / zoom;
    const top = (b.top - panY) / zoom;
    const width = b.width / zoom;
    const height = b.height / zoom;

    verticalTargets.push(left, left + width / 2, left + width);
    horizontalTargets.push(top, top + height / 2, top + height);
  }

  movingObj.setCoords();
  const vpt = canvas.viewportTransform;
  const zoom = vpt ? vpt[0] : 1;
  const panX = vpt ? vpt[4] : 0;
  const panY = vpt ? vpt[5] : 0;

  const mb = movingObj.getBoundingRect();
  const mLeft = (mb.left - panX) / zoom;
  const mTop = (mb.top - panY) / zoom;
  const mWidth = mb.width / zoom;
  const mHeight = mb.height / zoom;
  const mCenterX = mLeft + mWidth / 2;
  const mCenterY = mTop + mHeight / 2;
  const mRight = mLeft + mWidth;
  const mBottom = mTop + mHeight;

  const threshold = SNAP_THRESHOLD / Math.max(0.25, zoom);

  let bestDx: number | null = null;
  let bestVx: number | null = null;
  let minAbsDx = threshold + 0.001;

  const xPoints = [mLeft, mCenterX, mRight];
  for (const targetX of verticalTargets) {
    for (const px of xPoints) {
      const dx = targetX - px;
      const abs = Math.abs(dx);
      if (abs < minAbsDx) {
        minAbsDx = abs;
        bestDx = dx;
        bestVx = targetX;
      }
    }
  }

  let bestDy: number | null = null;
  let bestHy: number | null = null;
  let minAbsDy = threshold + 0.001;

  const yPoints = [mTop, mCenterY, mBottom];
  for (const targetY of horizontalTargets) {
    for (const py of yPoints) {
      const dy = targetY - py;
      const abs = Math.abs(dy);
      if (abs < minAbsDy) {
        minAbsDy = abs;
        bestDy = dy;
        bestHy = targetY;
      }
    }
  }

  if (bestDx !== null) {
    movingObj.set('left', (movingObj.left ?? 0) + bestDx);
  }
  if (bestDy !== null) {
    movingObj.set('top', (movingObj.top ?? 0) + bestDy);
  }
  if (bestDx !== null || bestDy !== null) {
    movingObj.setCoords();
  }

  return {
    vertical: bestVx !== null ? [bestVx] : [],
    horizontal: bestHy !== null ? [bestHy] : [],
  };
}

/**
 * Draws crisp 1px vibrant orange (`#F97316`) alignment guides on the Fabric canvas overlay.
 */
export function drawSnapGuidesOverlay(
  canvas: fabric.Canvas,
  guides: ActiveSnapGuides
): void {
  if (guides.vertical.length === 0 && guides.horizontal.length === 0) return;

  const ctx = canvas.getContext();
  if (!ctx) return;

  const vpt = canvas.viewportTransform;
  const zoom = vpt ? vpt[0] : 1;
  const panX = vpt ? vpt[4] : 0;
  const panY = vpt ? vpt[5] : 0;
  const w = canvas.getWidth();
  const h = canvas.getHeight();

  ctx.save();
  ctx.strokeStyle = GUIDE_COLOR;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);

  for (const sx of guides.vertical) {
    const vx = Math.round(sx * zoom + panX) + 0.5;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx, h);
    ctx.stroke();
  }

  for (const sy of guides.horizontal) {
    const vy = Math.round(sy * zoom + panY) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, vy);
    ctx.lineTo(w, vy);
    ctx.stroke();
  }

  ctx.restore();
}
