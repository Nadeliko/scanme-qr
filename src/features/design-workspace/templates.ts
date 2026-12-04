'use client';

import * as fabric from 'fabric';
import { INITIAL_STYLE_CONFIG } from '@/features/qr-generator/constants';
import type { QrTemplateDefinition } from '@/features/qr-generator/templates';
import type { QrContentType, QrStyleConfig } from '@/features/qr-generator/types';
import { WORKSPACE_STICKERS, type StickerIconId } from './elements';
import {
  LIVE_QR_OBJECT_ID,
  type ModularTemplateCategory,
  type ModularTemplateId,
  type PhotoFrameState,
} from './types';

export interface WorkspaceFabricObject extends fabric.FabricObject {
  qrObjectId?: string;
  photoSrc?: string;
  photoFrameEmpty?: boolean;
  photoCrop?: PhotoFrameState;
}

export interface ModularTemplateCatalogItem {
  id: ModularTemplateId;
  category: Exclude<ModularTemplateCategory, 'all' | 'thai'>;
  collection?: 'thai';
  accent: string;
  bg: string;
  dark?: boolean;
}

export const MODULAR_TEMPLATE_CATALOG: ModularTemplateCatalogItem[] = [
  { id: 'minimal-card', category: 'business', accent: '#18181b', bg: '#ffffff' },
  { id: 'cafe-wifi', category: 'cafe', accent: '#ea580c', bg: '#fff7ed' },
  { id: 'restaurant-menu', category: 'cafe', accent: '#9a3412', bg: '#fffbeb' },
  { id: 'coffee-craft', category: 'cafe', accent: '#78350f', bg: '#fef3c7' },
  { id: 'hotel-wifi', category: 'cafe', accent: '#0f172a', bg: '#f8fafc' },
  { id: 'payment-standee', category: 'payment', accent: '#f97316', bg: '#ffffff' },
  { id: 'promptpay-gold', category: 'payment', accent: '#1e3a8a', bg: '#eff6ff' },
  { id: 'tip-jar', category: 'payment', accent: '#e11d48', bg: '#fff1f2' },
  { id: 'delivery-order', category: 'payment', accent: '#16a34a', bg: '#f0fdf4' },
  { id: 'social-promo', category: 'social', accent: '#f97316', bg: '#fffcfa' },
  { id: 'line-oa', category: 'social', accent: '#06c755', bg: '#f0fdf4' },
  { id: 'ig-follow', category: 'social', accent: '#e1306c', bg: '#fdf2f8' },
  { id: 'google-review', category: 'social', accent: '#f59e0b', bg: '#ffffff' },
  { id: 'flash-sale', category: 'social', accent: '#ea580c', bg: '#ffedd5' },
  { id: 'business-card', category: 'business', accent: '#f97316', bg: '#18181b', dark: true },
  { id: 'event-pass', category: 'business', accent: '#18181b', bg: '#ffffff' },
  // New Studio Collection (14 original deconstructable layouts)
  { id: 'editorial-pay', category: 'payment', accent: '#27272a', bg: '#ece6df' },
  { id: 'mono-grid-menu', category: 'cafe', accent: '#111827', bg: '#f4f4f5' },
  { id: 'olive-checkout', category: 'payment', accent: '#5f7339', bg: '#e8e5dd' },
  { id: 'berry-sweet-pay', category: 'payment', accent: '#e15564', bg: '#ffd4d8' },
  { id: 'retro-blob-order', category: 'cafe', accent: '#0f4c24', bg: '#f7f5dc' },
  { id: 'rose-arch-pay', category: 'payment', accent: '#c98a96', bg: '#faf6f5' },
  { id: 'civic-megaphone', category: 'social', accent: '#2556a8', bg: '#eef2f9' },
  { id: 'pop-sticker-scan', category: 'social', accent: '#1b3563', bg: '#959dc4' },
  { id: 'amber-square-frame', category: 'business', accent: '#1f2937', bg: '#facc15' },
  { id: 'split-brand-card', category: 'business', accent: '#18181b', bg: '#ffffff' },
  { id: 'pastel-bank-pay', category: 'payment', accent: '#2b4a8c', bg: '#b7d3ec' },
  { id: 'emerald-survey', category: 'business', accent: '#0f766e', bg: '#ecfdf5' },
  { id: 'sunshine-feedback', category: 'business', accent: '#d97706', bg: '#fefce8' },
  { id: 'ribbon-vip-promo', category: 'social', accent: '#c2410c', bg: '#fff7ed' },
  // Thai Heritage (ชุดไทย) 10 Luxury & Minimalist Templates (also categorized across functional tabs!)
  { id: 'thai-chakkraphat', category: 'business', collection: 'thai', accent: '#e5c158', bg: '#141414', dark: true },
  { id: 'thai-chakri', category: 'business', collection: 'thai', accent: '#c5a059', bg: '#faf6ee' },
  { id: 'thai-siwalai', category: 'business', collection: 'thai', accent: '#f2d272', bg: '#7a1c1c', dark: true },
  { id: 'thai-boromphiman', category: 'business', collection: 'thai', accent: '#dfc78c', bg: '#1b2a4a', dark: true },
  { id: 'thai-dusit', category: 'social', collection: 'thai', accent: '#a65d6a', bg: '#f4e4e7' },
  { id: 'thai-chitralada', category: 'cafe', collection: 'thai', accent: '#24423a', bg: '#e8f0ec' },
  { id: 'thai-rueanton', category: 'cafe', collection: 'thai', accent: '#264653', bg: '#f7f4eb' },
  { id: 'thai-amarin', category: 'social', collection: 'thai', accent: '#d4af37', bg: '#3e1f3a', dark: true },
  { id: 'thai-isan', category: 'cafe', collection: 'thai', accent: '#9e3b33', bg: '#f5efe0' },
  { id: 'thai-siampop', category: 'payment', collection: 'thai', accent: '#d97742', bg: '#fdf6e3' },
];

export async function spawnSvgSticker(
  stickerId: StickerIconId,
  color?: string
): Promise<fabric.FabricObject | null> {
  const def = WORKSPACE_STICKERS.find((s) => s.id === stickerId);
  if (!def) return null;

  const svgStr = def.buildSvg(color ?? def.defaultColor);
  const parsed = await fabric.loadSVGFromString(svgStr);
  const validObjects = parsed.objects.filter(
    (o): o is fabric.FabricObject => Boolean(o)
  );
  if (validObjects.length === 0) return null;

  const group = fabric.util.groupSVGElements(validObjects, parsed.options);
  group.set({
    originX: 'center',
    originY: 'center',
  });
  return group;
}

/**
 * Applies a modular (100% deconstructable) template onto the open freeform Fabric.js canvas.
 * Keeps `live-qr-object` intact and spawns every card, badge, icon, and text as separate unlocked objects.
 */
export async function applyModularTemplate(
  canvas: fabric.Canvas,
  templateId: ModularTemplateId,
  isThai: boolean
): Promise<void> {
  const cx = canvas.getWidth() / 2;
  const cy = canvas.getHeight() / 2;

  const existingObjects = canvas.getObjects() as WorkspaceFabricObject[];
  const liveQr = existingObjects.find((o) => o.qrObjectId === LIVE_QR_OBJECT_ID);

  for (const obj of [...existingObjects]) {
    if (obj !== liveQr) {
      canvas.remove(obj);
    }
  }

  const fitScale = Math.min(
    1,
    (canvas.getWidth() - 40) / 360,
    (canvas.getHeight() - 80) / 480
  );
  const s = Math.max(0.68, fitScale);

  const positionQr = (offsetX: number, offsetY: number, targetVisualSize: number) => {
    if (!liveQr) return;
    const baseW = liveQr.width || 1024;
    const targetScale = (targetVisualSize * s) / baseW;
    liveQr.set({
      left: cx + offsetX * s,
      top: cy + offsetY * s,
      scaleX: targetScale,
      scaleY: targetScale,
      angle: 0,
      originX: 'center',
      originY: 'center',
    });
    liveQr.setCoords();
  };

  const makeGrad = (
    stops: Array<{ offset: number; color: string }>,
    x2 = 1,
    y2 = 1
  ) =>
    new fabric.Gradient({
      type: 'linear',
      gradientUnits: 'percentage',
      coords: { x1: 0, y1: 0, x2, y2 },
      colorStops: stops,
    });

  const spawnThaiArtCard = async (
    artUrl: string,
    width: number,
    height: number,
    rx: number,
    shadowColor: string,
    fallbackBg: string
  ): Promise<fabric.FabricObject> => {
    try {
      const img = await fabric.FabricImage.fromURL(artUrl, {
        crossOrigin: 'anonymous',
      });
      const imgW = img.width || 900;
      const imgH = img.height || 1200;
      const scaleX = width / imgW;
      const scaleY = height / imgH;
      const clip = new fabric.Rect({
        width: imgW,
        height: imgH,
        rx: rx / scaleX,
        ry: rx / scaleY,
        originX: 'center',
        originY: 'center',
      });
      img.set({
        left: cx,
        top: cy,
        scaleX,
        scaleY,
        originX: 'center',
        originY: 'center',
        clipPath: clip,
        shadow: new fabric.Shadow({
          color: shadowColor,
          blur: 32,
          offsetX: 0,
          offsetY: 14,
        }),
      });
      return img;
    } catch {
      return new fabric.Rect({
        left: cx,
        top: cy,
        width,
        height,
        rx,
        ry: rx,
        fill: fallbackBg,
        originX: 'center',
        originY: 'center',
        shadow: new fabric.Shadow({
          color: shadowColor,
          blur: 32,
          offsetX: 0,
          offsetY: 14,
        }),
      });
    }
  };

  const spawnOrnamentImage = async (
    ornUrl: string,
    left: number,
    top: number,
    targetW: number,
    targetH?: number,
    flipX = false,
    flipY = false,
    clipRx = 0
  ): Promise<fabric.FabricObject | null> => {
    try {
      const img = await fabric.FabricImage.fromURL(ornUrl, {
        crossOrigin: 'anonymous',
      });
      const imgW = img.width || 240;
      const imgH = img.height || 240;
      const sx = targetW / imgW;
      const sy = targetH ? targetH / imgH : sx;
      const clipPath =
        clipRx > 0
          ? new fabric.Rect({
              width: imgW,
              height: imgH,
              rx: clipRx / sx,
              ry: clipRx / sy,
              originX: 'center',
              originY: 'center',
            })
          : undefined;
      img.set({
        left,
        top,
        scaleX: flipX ? -sx : sx,
        scaleY: flipY ? -sy : sy,
        originX: 'center',
        originY: 'center',
        ...(clipPath ? { clipPath } : {}),
      });
      return img;
    } catch {
      return null;
    }
  };

  /** Full-bleed rounded-top curved header path that aligns flush inside a poster card */
  const makeArchHeader = (
    cardW: number,
    cardH: number,
    headerH: number,
    curveDepth: number,
    radius: number,
    fill: string | fabric.Gradient<'linear'>
  ) => {
    const hw = cardW / 2;
    const hh = cardH / 2;
    const topY = -hh;
    const sideEndY = topY + headerH;
    const d = `M ${-hw + radius} ${topY} H ${hw - radius} Q ${hw} ${topY} ${hw} ${topY + radius} V ${sideEndY} Q 0 ${sideEndY + curveDepth} ${-hw} ${sideEndY} V ${topY + radius} Q ${-hw} ${topY} ${-hw + radius} ${topY} Z`;
    return new fabric.Path(d, {
      left: cx,
      top: cy - hh + (headerH + Math.max(0, curveDepth * 0.5)) / 2,
      fill,
      originX: 'center',
      originY: 'center',
    });
  };

  if (templateId === 'qr-only') {
    positionQr(0, 0, 230);
    if (liveQr) canvas.bringObjectToFront(liveQr);
    if (typeof (canvas as fabric.Canvas).discardActiveObject === 'function') {
      (canvas as fabric.Canvas).discardActiveObject();
    }
    canvas.requestRenderAll();
    return;
  }

  // 1. Minimalist Card — Canva-Pro Editorial Warm-Apricot Gradient Poster
  if (templateId === 'minimal-card') {
    const W = 324 * s;
    const H = 446 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: makeGrad([
        { offset: 0, color: '#fffbf7' },
        { offset: 0.55, color: '#fff2e6' },
        { offset: 1, color: '#fde4cf' },
      ], 0.3, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(124,45,18,0.14)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const kicker = new fabric.IText(isThai ? 'ยินดีต้อนรับ' : 'WELCOME', {
      left: cx, top: cy - 186 * s, fontFamily: 'Prompt', fontSize: Math.round(10.5 * s), fontWeight: '700',
      charSpacing: 260, fill: '#ea580c', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สแกนที่นี่' : 'SCAN ME', {
      left: cx, top: cy - 144 * s, fontFamily: 'Playfair Display', fontSize: Math.round(38 * s), fontWeight: '700',
      fill: '#18181b', textAlign: 'center', originX: 'center', originY: 'center',
    });
    const rule = new fabric.Rect({
      left: cx, top: cy - 110 * s, width: 56 * s, height: 2.5 * s, rx: 1.5 * s, ry: 1.5 * s,
      fill: '#f97316', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 20 * s, width: 214 * s, height: 214 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(154,52,18,0.16)', blur: 28, offsetX: 0, offsetY: 14 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#f97316');
    if (corners) corners.set({ left: cx, top: cy + 20 * s, scaleX: (192 * s) / 160, scaleY: (192 * s) / 160 });
    const subtitle = new fabric.IText(
      isThai ? 'เปิดกล้องมือถือเพื่อสแกนคิวอาร์โค้ด' : 'POINT YOUR CAMERA TO SCAN',
      {
        left: cx, top: cy + 168 * s, fontFamily: 'Prompt', fontSize: Math.round(10.5 * s), fontWeight: '700',
        charSpacing: 140, fill: '#7c2d12', textAlign: 'center', originX: 'center', originY: 'center',
      }
    );
    const brandFoot = new fabric.IText('QREATING STUDIO', {
      left: cx, top: cy + 194 * s, fontFamily: 'Inter', fontSize: Math.round(9.5 * s), fontWeight: '600',
      charSpacing: 200, fill: '#a16207', opacity: 0.75, originX: 'center', originY: 'center',
    });
    canvas.add(card, kicker, title, rule, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(subtitle, brandFoot);
    positionQr(0, 20, 168);
  }

  // 2. Cafe Wi-Fi — Canva-Pro Espresso Arch Split Poster
  else if (templateId === 'cafe-wifi') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#fdf8f3', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(69,26,3,0.18)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 190 * s, 44 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#c2410c' },
        { offset: 0.55, color: '#ea580c' },
        { offset: 1, color: '#f97316' },
      ], 1, 1)
    );
    const wifiIcon = await spawnSvgSticker('wifi', '#ffffff');
    if (wifiIcon) wifiIcon.set({ left: cx, top: cy - 178 * s, scaleX: 0.62 * s, scaleY: 0.62 * s });
    const headerText = new fabric.IText('FREE WI-FI', {
      left: cx, top: cy - 130 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
      charSpacing: 60, fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const headerSub = new fabric.IText(isThai ? 'สแกนเชื่อมต่ออินเทอร์เน็ตทันที' : 'SCAN TO CONNECT INSTANTLY', {
      left: cx, top: cy - 98 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '600',
      charSpacing: 140, fill: '#ffedd5', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 204 * s, height: 204 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(124,45,18,0.18)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#ea580c');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const netPill = new fabric.Rect({
      left: cx, top: cy + 148 * s, width: 256 * s, height: 32 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ffffff', stroke: '#fed7aa', strokeWidth: 1.5, originX: 'center', originY: 'center',
    });
    const netName = new fabric.IText(isThai ? 'Wi-Fi : MyCafe_5G' : 'Network : MyCafe_5G', {
      left: cx, top: cy + 148 * s, fontFamily: 'Prompt', fontSize: Math.round(13 * s), fontWeight: '700',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const passText = new fabric.IText(isThai ? 'รหัสผ่าน : coffee2026' : 'Password : coffee2026', {
      left: cx, top: cy + 186 * s, fontFamily: 'Sarabun', fontSize: Math.round(12.5 * s), fontWeight: '700',
      fill: '#9a3412', originX: 'center', originY: 'center',
    });
    canvas.add(card, archTop);
    if (wifiIcon) canvas.add(wifiIcon);
    canvas.add(headerText, headerSub, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(netPill, netName, passText);
    positionQr(0, 12, 160);
  }

  // 3. Restaurant Digital Menu — Canva-Pro Luxury Emerald & Champagne Gold Bistro
  else if (templateId === 'restaurant-menu') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 22 * s, ry: 22 * s,
      fill: makeGrad([
        { offset: 0, color: '#065f46' },
        { offset: 0.55, color: '#064e3b' },
        { offset: 1, color: '#022c22' },
      ], 0.2, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(2,44,34,0.32)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const goldFrame = new fabric.Rect({
      left: cx, top: cy, width: W - 22 * s, height: H - 22 * s, rx: 14 * s, ry: 14 * s,
      fill: 'transparent', stroke: '#e5c158', strokeWidth: 1.4, opacity: 0.85, originX: 'center', originY: 'center',
    });
    const kicker = new fabric.IText(isThai ? 'สแกนเพื่อสั่งอาหาร' : 'SCAN TO ORDER', {
      left: cx, top: cy - 178 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 220, fill: '#e5c158', originX: 'center', originY: 'center',
    });
    const menuTitle = new fabric.IText(isThai ? 'เมนูอาหาร' : 'OUR MENU', {
      left: cx, top: cy - 138 * s, fontFamily: 'Playfair Display', fontSize: Math.round(36 * s), fontWeight: '700',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const divider = await spawnSvgSticker('ornament-divider', '#e5c158');
    if (divider) divider.set({ left: cx, top: cy - 104 * s, scaleX: (176 * s) / 220, scaleY: 0.68 * s });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 16 * s, width: 200 * s, height: 200 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.32)', blur: 24, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#d4af37');
    if (corners) corners.set({ left: cx, top: cy + 16 * s, scaleX: (182 * s) / 160, scaleY: (182 * s) / 160 });
    const tablePill = new fabric.Rect({
      left: cx, top: cy + 150 * s, width: 196 * s, height: 32 * s, rx: 16 * s, ry: 16 * s,
      fill: '#e5c158', originX: 'center', originY: 'center',
    });
    const shop = new fabric.IText(isThai ? 'โต๊ะ 01 · BISTRO' : 'TABLE 01 · BISTRO', {
      left: cx, top: cy + 150 * s, fontFamily: 'Prompt', fontSize: Math.round(12.5 * s), fontWeight: '800',
      charSpacing: 100, fill: '#022c22', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'อาหารและเครื่องดื่มปรุงสดใหม่ทุกจาน' : 'Freshly crafted dishes & drinks', {
      left: cx, top: cy + 186 * s, fontFamily: 'Sarabun', fontSize: Math.round(11.5 * s), fontWeight: '600',
      fill: '#a7f3d0', originX: 'center', originY: 'center',
    });
    canvas.add(card, goldFrame, kicker, menuTitle);
    if (divider) canvas.add(divider);
    canvas.add(qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(tablePill, shop, sub);
    positionQr(0, 16, 158);
  }

  // 4. Payment Standee — Canva-Pro Sunset Gradient Arch Checkout
  else if (templateId === 'payment-standee') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(234,88,12,0.18)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 186 * s, 46 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#ea580c' },
        { offset: 0.55, color: '#f97316' },
        { offset: 1, color: '#fbbf24' },
      ], 1, 1)
    );
    const kicker = new fabric.IText(isThai ? 'ชำระเงินไร้สัมผัส' : 'CONTACTLESS CHECKOUT', {
      left: cx, top: cy - 178 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 180, fill: '#fff7ed', originX: 'center', originY: 'center',
    });
    const badgeText = new fabric.IText(isThai ? 'สแกนจ่ายเงิน' : 'SCAN TO PAY', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 208 * s, height: 208 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(234,88,12,0.20)', blur: 28, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#f97316');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (186 * s) / 160, scaleY: (186 * s) / 160 });
    const shopName = new fabric.IText(isThai ? 'ชื่อร้านค้าของคุณ' : 'YOUR SHOP NAME', {
      left: cx, top: cy + 148 * s, fontFamily: 'Prompt', fontSize: Math.round(18 * s), fontWeight: '800',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const payPill = new fabric.Rect({
      left: cx, top: cy + 184 * s, width: 232 * s, height: 28 * s, rx: 14 * s, ry: 14 * s,
      fill: '#fff7ed', stroke: '#fed7aa', strokeWidth: 1.2, originX: 'center', originY: 'center',
    });
    const promptPayLabel = new fabric.IText(
      isThai ? 'รองรับ PromptPay ทุกธนาคาร' : 'PromptPay & Mobile Banking',
      {
        left: cx, top: cy + 184 * s, fontFamily: 'Sarabun', fontSize: Math.round(12 * s), fontWeight: '700',
        fill: '#ea580c', originX: 'center', originY: 'center',
      }
    );
    canvas.add(card, archTop, kicker, badgeText, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(shopName, payPill, promptPayLabel);
    positionQr(0, 12, 162);
  }

  // 5. Tip Jar / Buy Me a Coffee — Canva-Pro Rose-Peach Gradient Boutique Card
  else if (templateId === 'tip-jar') {
    const W = 324 * s;
    const H = 446 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 26 * s, ry: 26 * s,
      fill: makeGrad([
        { offset: 0, color: '#fff1f2' },
        { offset: 0.6, color: '#ffe4e6' },
        { offset: 1, color: '#fecdd3' },
      ], 0.3, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(190,18,60,0.16)', blur: 28, offsetX: 0, offsetY: 12 }),
    });
    const heart = await spawnSvgSticker('heart', '#e11d48');
    if (heart) heart.set({ left: cx, top: cy - 178 * s, scaleX: 0.62 * s, scaleY: 0.62 * s });
    const title = new fabric.IText(isThai ? 'เลี้ยงกาแฟเรา' : 'TIP JAR', {
      left: cx, top: cy - 130 * s, fontFamily: 'Playfair Display', fontSize: Math.round(34 * s), fontWeight: '700',
      fill: '#881337', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 14 * s, width: 206 * s, height: 206 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(190,18,60,0.16)', blur: 24, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#e11d48');
    if (corners) corners.set({ left: cx, top: cy + 14 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const sub = new fabric.IText(isThai ? 'ขอบคุณทุกกำลังใจที่มอบให้ครับ ♥' : 'Thank you for your sweet support ♥', {
      left: cx, top: cy + 158 * s, fontFamily: 'Mali', fontSize: Math.round(14.5 * s), fontWeight: '700',
      fill: '#9f1239', originX: 'center', originY: 'center',
    });
    const foot = new fabric.IText(isThai ? 'สแกนเพื่อสนับสนุนทีมงาน' : 'SCAN TO SUPPORT OUR TEAM', {
      left: cx, top: cy + 188 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 140, fill: '#be123c', opacity: 0.8, originX: 'center', originY: 'center',
    });
    canvas.add(card);
    if (heart) canvas.add(heart);
    canvas.add(title, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(sub, foot);
    positionQr(0, 14, 162);
  }

  // 6. Social / Menu Promo — Canva-Pro Vibrant Freeform Editorial
  else if (templateId === 'social-promo') {
    const headline = new fabric.IText(
      isThai ? 'ติดตามโปรลับ\nกดสแกนเลย!' : 'EXCLUSIVE\nSCAN NOW!',
      {
        left: cx, top: cy - 160 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
        fill: '#18181b', stroke: '#ffffff', strokeWidth: 6, paintFirst: 'stroke',
        textAlign: 'center', lineHeight: 1.05, originX: 'center', originY: 'center',
      }
    );
    const pointer = await spawnSvgSticker('curved-pointer', '#f97316');
    if (pointer) pointer.set({ left: cx - 128 * s, top: cy - 78 * s, scaleX: 0.72 * s, scaleY: 0.72 * s, angle: -18 });
    const sparks = await spawnSvgSticker('sparkle-cluster', '#f59e0b');
    if (sparks) sparks.set({ left: cx + 128 * s, top: cy - 146 * s, scaleX: 0.66 * s, scaleY: 0.66 * s });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 4 * s, width: 214 * s, height: 214 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', stroke: '#18181b', strokeWidth: 2.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: '#f97316', blur: 0, offsetX: 8 * s, offsetY: 8 * s }),
    });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 150 * s, width: 224 * s, height: 44 * s, rx: 22 * s, ry: 22 * s,
      fill: '#18181b', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(24,24,27,0.22)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const ctaText = new fabric.IText('@YOURBRAND', {
      left: cx, top: cy + 150 * s, fontFamily: 'Prompt', fontSize: Math.round(16 * s), fontWeight: '800',
      charSpacing: 100, fill: '#ffffff', originX: 'center', originY: 'center',
    });
    canvas.add(headline, qrPlate);
    if (pointer) canvas.add(pointer);
    if (sparks) canvas.add(sparks);
    canvas.add(ctaPill, ctaText);
    positionQr(0, -4, 174);
  }

  // 7. 5-Star Google Review — Canva-Pro Warm Gold-Glow Standee
  else if (templateId === 'google-review') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: makeGrad([
        { offset: 0, color: '#fffdf7' },
        { offset: 0.6, color: '#fef9e7' },
        { offset: 1, color: '#fde68a' },
      ], 0.2, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(180,83,9,0.16)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const stars = new fabric.IText('★ ★ ★ ★ ★', {
      left: cx, top: cy - 178 * s, fontFamily: 'Inter', fontSize: Math.round(26 * s), fontWeight: '700',
      fill: '#f59e0b', originX: 'center', originY: 'center',
    });
    const headline = new fabric.IText(isThai ? 'รีวิวให้เรา 5 ดาว' : 'RATE US 5 STARS', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(28 * s), fontWeight: '800',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const subTop = new fabric.IText(isThai ? 'ทุกคะแนนของคุณคือกำลังใจสำคัญ' : 'YOUR FEEDBACK MEANS THE WORLD', {
      left: cx, top: cy - 102 * s, fontFamily: 'Prompt', fontSize: Math.round(9.5 * s), fontWeight: '700',
      charSpacing: 130, fill: '#b45309', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 16 * s, width: 208 * s, height: 208 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(217,119,6,0.20)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#f59e0b');
    if (corners) corners.set({ left: cx, top: cy + 16 * s, scaleX: (186 * s) / 160, scaleY: (186 * s) / 160 });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 164 * s, width: 242 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนรับส่วนลดพิเศษครั้งถัดไป' : 'SCAN FOR A THANK-YOU GIFT', {
      left: cx, top: cy + 164 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      fill: '#fde047', originX: 'center', originY: 'center',
    });
    canvas.add(card, stars, headline, subTop, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(ctaPill, sub);
    positionQr(0, 16, 162);
  }

  // 8. Flash Sale Promo — Canva-Pro Neo-Brutalist Sunset Poster
  else if (templateId === 'flash-sale') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: makeGrad([
        { offset: 0, color: '#ff512f' },
        { offset: 0.55, color: '#f97316' },
        { offset: 1, color: '#fbbf24' },
      ], 1, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(234,88,12,0.28)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const kickerPill = new fabric.Rect({
      left: cx, top: cy - 182 * s, width: 146 * s, height: 26 * s, rx: 13 * s, ry: 13 * s,
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const kicker = new fabric.IText('LIMITED OFFER', {
      left: cx, top: cy - 182 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '800',
      charSpacing: 160, fill: '#fde047', originX: 'center', originY: 'center',
    });
    const saleText = new fabric.IText(isThai ? 'ลด 20%!' : '20% OFF', {
      left: cx, top: cy - 130 * s, fontFamily: 'Kanit', fontSize: Math.round(46 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: '#18181b', blur: 0, offsetX: 4 * s, offsetY: 4 * s }),
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 16 * s, width: 204 * s, height: 204 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', stroke: '#18181b', strokeWidth: 3, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: '#18181b', blur: 0, offsetX: 7 * s, offsetY: 7 * s }),
    });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 164 * s, width: 248 * s, height: 42 * s, rx: 21 * s, ry: 21 * s,
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const cta = new fabric.IText(isThai ? 'สแกนรับคูปองทันที' : 'SCAN TO CLAIM COUPON', {
      left: cx, top: cy + 164 * s, fontFamily: 'Prompt', fontSize: Math.round(14 * s), fontWeight: '800',
      charSpacing: 60, fill: '#ffffff', originX: 'center', originY: 'center',
    });
    canvas.add(card, kickerPill, kicker, saleText, qrPlate, ctaPill, cta);
    positionQr(0, 16, 166);
  }

  // 9. Sleek Dark Business Card (Horizontal) — Canva-Pro Obsidian & Copper Executive
  else if (templateId === 'business-card') {
    const W = 398 * s;
    const H = 236 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 20 * s, ry: 20 * s,
      fill: makeGrad([
        { offset: 0, color: '#27272a' },
        { offset: 0.55, color: '#18181b' },
        { offset: 1, color: '#09090b' },
      ], 1, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.34)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const copperBar = new fabric.Rect({
      left: cx - 172 * s, top: cy, width: 5 * s, height: 152 * s, rx: 2.5 * s, ry: 2.5 * s,
      fill: makeGrad([
        { offset: 0, color: '#fbbf24' },
        { offset: 0.5, color: '#f97316' },
        { offset: 1, color: '#ea580c' },
      ], 0, 1),
      originX: 'center', originY: 'center',
    });
    const name = new fabric.IText(isThai ? 'สมชาย ใจดี' : 'ALEX MORGAN', {
      left: cx - 72 * s, top: cy - 48 * s, fontFamily: 'Prompt', fontSize: Math.round(23 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const role = new fabric.IText(isThai ? 'FOUNDER · QREATING' : 'FOUNDER · QREATING', {
      left: cx - 72 * s, top: cy - 16 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 180, fill: '#fb923c', originX: 'center', originY: 'center',
    });
    const thinRule = new fabric.Rect({
      left: cx - 72 * s, top: cy + 8 * s, width: 120 * s, height: 1, fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    const contact = new fabric.IText('081-234-5678\nhello@qreating.app', {
      left: cx - 72 * s, top: cy + 46 * s, fontFamily: 'Inter', fontSize: Math.round(11.5 * s),
      fill: '#d4d4d8', textAlign: 'center', lineHeight: 1.5, originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx + 108 * s, top: cy, width: 154 * s, height: 154 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.4)', blur: 20, offsetX: 0, offsetY: 8 }),
    });
    canvas.add(card, copperBar, name, role, thinRule, contact, qrPlate);
    positionQr(108, 0, 130);
  }

  // 10. Event VIP Pass / Ticket — Canva-Pro Midnight Gold Concert Pass
  else if (templateId === 'event-pass') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(24,24,27,0.20)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const topStub = makeArchHeader(
      W, H, 152 * s, 26 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#27272a' },
        { offset: 1, color: '#09090b' },
      ], 1, 1)
    );
    const crown = await spawnSvgSticker('crown', '#fbbf24');
    if (crown) crown.set({ left: cx, top: cy - 184 * s, scaleX: 0.54 * s, scaleY: 0.54 * s });
    const vipText = new fabric.IText('VIP PASS', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
      charSpacing: 140, fill: '#fbbf24', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 8 * s, width: 198 * s, height: 198 * s, rx: 20 * s, ry: 20 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(24,24,27,0.16)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#18181b');
    if (corners) corners.set({ left: cx, top: cy + 8 * s, scaleX: (180 * s) / 160, scaleY: (180 * s) / 160 });
    const divider = new fabric.Line([-136 * s, 0, 136 * s, 0], {
      left: cx, top: cy + 124 * s, stroke: '#e4e4e7', strokeWidth: 2, strokeDashArray: [6, 5],
      originX: 'center', originY: 'center',
    });
    const eventTitle = new fabric.IText(isThai ? 'งานเปิดตัวสินค้า 2026' : 'LAUNCH EVENT 2026', {
      left: cx, top: cy + 156 * s, fontFamily: 'Prompt', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const eventSub = new fabric.IText(isThai ? 'แสดง QR นี้ที่จุดลงทะเบียน' : 'PRESENT THIS QR AT CHECK-IN', {
      left: cx, top: cy + 186 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 140, fill: '#71717a', originX: 'center', originY: 'center',
    });
    canvas.add(card, topStub);
    if (crown) canvas.add(crown);
    canvas.add(vipText, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(divider, eventTitle, eventSub);
    positionQr(0, 8, 156);
  }

  // 11. Coffee Craft Standee — Canva-Pro Roasted Espresso & Cream Arch
  else if (templateId === 'coffee-craft') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#faf3e8', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(69,26,3,0.20)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 184 * s, 42 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#451a03' },
        { offset: 0.6, color: '#78350f' },
        { offset: 1, color: '#92400e' },
      ], 0.5, 1)
    );
    const icon = await spawnSvgSticker('coffee', '#fde68a');
    if (icon) icon.set({ left: cx, top: cy - 180 * s, scaleX: 0.62 * s, scaleY: 0.62 * s });
    const headline = new fabric.IText(isThai ? 'เมนูคาเฟ่' : 'COFFEE', {
      left: cx, top: cy - 126 * s, fontFamily: 'Playfair Display', fontSize: Math.round(36 * s), fontWeight: '700',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 14 * s, width: 204 * s, height: 204 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(69,26,3,0.18)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#92400e');
    if (corners) corners.set({ left: cx, top: cy + 14 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const title = new fabric.IText(isThai ? 'เครื่องดื่ม & เบเกอรี่คั่วสด' : 'ARTISAN ROASTERY MENU', {
      left: cx, top: cy + 150 * s, fontFamily: 'Prompt', fontSize: Math.round(15 * s), fontWeight: '800',
      fill: '#451a03', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนเพื่อสั่งล่วงหน้าได้เลย' : 'SCAN TO BROWSE DAILY ROASTS', {
      left: cx, top: cy + 180 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 120, fill: '#92400e', originX: 'center', originY: 'center',
    });
    canvas.add(card, archTop);
    if (icon) canvas.add(icon);
    canvas.add(headline, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(title, sub);
    positionQr(0, 14, 160);
  }

  // 12. Hotel Guest Wi-Fi — Canva-Pro 5-Star Velvet Navy & Champagne Gold
  else if (templateId === 'hotel-wifi') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 22 * s, ry: 22 * s,
      fill: makeGrad([
        { offset: 0, color: '#0f172a' },
        { offset: 0.6, color: '#1e293b' },
        { offset: 1, color: '#090d16' },
      ], 0.3, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(15,23,42,0.34)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const innerLine = new fabric.Rect({
      left: cx, top: cy, width: W - 22 * s, height: H - 22 * s, rx: 14 * s, ry: 14 * s,
      fill: 'transparent', stroke: '#e5c158', strokeWidth: 1.2, opacity: 0.75, originX: 'center', originY: 'center',
    });
    const kicker = new fabric.IText('WELCOME', {
      left: cx, top: cy - 178 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 280, fill: '#e5c158', originX: 'center', originY: 'center',
    });
    const label = new fabric.IText('Guest Wi-Fi', {
      left: cx, top: cy - 138 * s, fontFamily: 'Playfair Display', fontSize: Math.round(34 * s), fontWeight: '700',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const divider = await spawnSvgSticker('ornament-divider', '#e5c158');
    if (divider) divider.set({ left: cx, top: cy - 104 * s, scaleX: (170 * s) / 220, scaleY: 0.66 * s });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 16 * s, width: 198 * s, height: 198 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.35)', blur: 24, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#d4af37');
    if (corners) corners.set({ left: cx, top: cy + 16 * s, scaleX: (180 * s) / 160, scaleY: (180 * s) / 160 });
    const room = new fabric.IText(isThai ? 'ยินดีต้อนรับสู่ห้องพักของคุณ' : 'ENJOY YOUR STAY', {
      left: cx, top: cy + 150 * s, fontFamily: 'Prompt', fontSize: Math.round(14.5 * s), fontWeight: '700',
      charSpacing: 80, fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const pass = new fabric.IText(isThai ? 'สแกนเพื่อเชื่อมต่ออัตโนมัติ' : 'SCAN TO CONNECT AUTOMATICALLY', {
      left: cx, top: cy + 180 * s, fontFamily: 'Inter', fontSize: Math.round(9.5 * s), fontWeight: '600',
      charSpacing: 140, fill: '#cbd5e1', originX: 'center', originY: 'center',
    });
    canvas.add(card, innerLine, kicker, label);
    if (divider) canvas.add(divider);
    canvas.add(qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(room, pass);
    positionQr(0, 16, 156);
  }

  // 13. PromptPay Navy / Gold — Canva-Pro Royal Thai Banking Standee
  else if (templateId === 'promptpay-gold') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(30,58,138,0.20)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 182 * s, 40 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#1e3a8a' },
        { offset: 0.65, color: '#172554' },
        { offset: 1, color: '#0f172a' },
      ], 0.4, 1)
    );
    const kicker = new fabric.IText('THAI QR PAYMENT', {
      left: cx, top: cy - 178 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '800',
      charSpacing: 200, fill: '#fde047', originX: 'center', originY: 'center',
    });
    const topText = new fabric.IText(isThai ? 'พร้อมเพย์' : 'PromptPay', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(36 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const goldStrip = new fabric.Rect({
      left: cx, top: cy - 102 * s, width: 64 * s, height: 3 * s, rx: 1.5 * s, ry: 1.5 * s,
      fill: '#eab308', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 206 * s, height: 206 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(30,58,138,0.20)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#1e3a8a');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const accPill = new fabric.Rect({
      left: cx, top: cy + 148 * s, width: 252 * s, height: 34 * s, rx: 17 * s, ry: 17 * s,
      fill: '#eff6ff', stroke: '#bfdbfe', strokeWidth: 1.5, originX: 'center', originY: 'center',
    });
    const acc = new fabric.IText(isThai ? 'ชื่อบัญชี : ร้านของคุณ' : 'Account : Your Shop', {
      left: cx, top: cy + 148 * s, fontFamily: 'Prompt', fontSize: Math.round(13.5 * s), fontWeight: '800',
      fill: '#1e3a8a', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนจ่ายได้ทุกแอปธนาคาร' : 'ACCEPTED BY ALL MOBILE BANKS', {
      left: cx, top: cy + 186 * s, fontFamily: 'Prompt', fontSize: Math.round(10.5 * s), fontWeight: '700',
      charSpacing: 100, fill: '#3b82f6', originX: 'center', originY: 'center',
    });
    canvas.add(card, archTop, kicker, topText, goldStrip, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(accPill, acc, sub);
    positionQr(0, 12, 160);
  }

  // 14. Delivery Order Card — Canva-Pro Fresh Emerald Arch Standee
  else if (templateId === 'delivery-order') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(22,163,74,0.18)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 184 * s, 44 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#15803d' },
        { offset: 0.6, color: '#16a34a' },
        { offset: 1, color: '#22c55e' },
      ], 1, 1)
    );
    const kicker = new fabric.IText(isThai ? 'ส่งตรงถึงหน้าบ้าน' : 'FAST DOORSTEP DELIVERY', {
      left: cx, top: cy - 178 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 160, fill: '#dcfce7', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สั่งเดลิเวอรี' : 'ORDER NOW', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 206 * s, height: 206 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(22,163,74,0.18)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#16a34a');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const hoursPill = new fabric.Rect({
      left: cx, top: cy + 148 * s, width: 248 * s, height: 34 * s, rx: 17 * s, ry: 17 * s,
      fill: '#f0fdf4', stroke: '#86efac', strokeWidth: 1.5, originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'เปิดรับออเดอร์ทุกวัน 09:00–21:00' : 'Open daily 09:00 – 21:00', {
      left: cx, top: cy + 148 * s, fontFamily: 'Sarabun', fontSize: Math.round(12.5 * s), fontWeight: '700',
      fill: '#166534', originX: 'center', originY: 'center',
    });
    const note = new fabric.IText(isThai ? 'สแกนสั่งไว ส่งตรงถึงบ้านคุณ' : 'FRESH & FAST TO YOUR DOOR', {
      left: cx, top: cy + 186 * s, fontFamily: 'Prompt', fontSize: Math.round(10 * s), fontWeight: '700',
      charSpacing: 120, fill: '#15803d', originX: 'center', originY: 'center',
    });
    canvas.add(card, archTop, kicker, title, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(hoursPill, sub, note);
    positionQr(0, 12, 160);
  }

  // 15. LINE OA Add Friend — Canva-Pro Official LINE Gradient Arch
  else if (templateId === 'line-oa') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(6,199,85,0.18)', blur: 30, offsetX: 0, offsetY: 14 }),
    });
    const archTop = makeArchHeader(
      W, H, 184 * s, 44 * s, 24 * s,
      makeGrad([
        { offset: 0, color: '#059669' },
        { offset: 0.55, color: '#06c755' },
        { offset: 1, color: '#34d399' },
      ], 1, 1)
    );
    const topSub = new fabric.IText('LINE OFFICIAL ACCOUNT', {
      left: cx, top: cy - 178 * s, fontFamily: 'Inter', fontSize: Math.round(10 * s), fontWeight: '800',
      charSpacing: 180, fill: '#dcfce7', originX: 'center', originY: 'center',
    });
    const topLabel = new fabric.IText(isThai ? 'แอดไลน์เลย!' : 'ADD LINE', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(36 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 206 * s, height: 206 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(6,199,85,0.20)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#06c755');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const handlePill = new fabric.Rect({
      left: cx, top: cy + 148 * s, width: 220 * s, height: 36 * s, rx: 18 * s, ry: 18 * s,
      fill: '#06c755', originX: 'center', originY: 'center',
    });
    const handle = new fabric.IText('@yourlineoa', {
      left: cx, top: cy + 148 * s, fontFamily: 'Inter', fontSize: Math.round(15.5 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'รับคูปองส่วนลดและสะสมแต้มพิเศษ' : 'Get exclusive coupons & rewards', {
      left: cx, top: cy + 188 * s, fontFamily: 'Sarabun', fontSize: Math.round(12 * s), fontWeight: '600',
      fill: '#52525b', originX: 'center', originY: 'center',
    });
    canvas.add(card, archTop, topSub, topLabel, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(handlePill, handle, sub);
    positionQr(0, 12, 160);
  }

  // 16. Instagram Follow Card — Canva-Pro Authentic Multi-Stop IG Gradient
  else if (templateId === 'ig-follow') {
    const W = 324 * s;
    const H = 448 * s;
    const card = new fabric.Rect({
      left: cx, top: cy, width: W, height: H, rx: 26 * s, ry: 26 * s,
      fill: makeGrad([
        { offset: 0, color: '#833ab4' },
        { offset: 0.4, color: '#e1306c' },
        { offset: 0.78, color: '#f77737' },
        { offset: 1, color: '#fcaf45' },
      ], 1, 1),
      originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(225,48,108,0.28)', blur: 32, offsetX: 0, offsetY: 14 }),
    });
    const kicker = new fabric.IText('INSTAGRAM', {
      left: cx, top: cy - 180 * s, fontFamily: 'Inter', fontSize: Math.round(10.5 * s), fontWeight: '800',
      charSpacing: 240, fill: '#fce7f3', originX: 'center', originY: 'center',
    });
    const topLabel = new fabric.IText(isThai ? 'ติดตามเรา!' : 'FOLLOW US', {
      left: cx, top: cy - 136 * s, fontFamily: 'Kanit', fontSize: Math.round(36 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 12 * s, width: 208 * s, height: 208 * s, rx: 26 * s, ry: 26 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(131,58,180,0.32)', blur: 28, offsetX: 0, offsetY: 14 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#e1306c');
    if (corners) corners.set({ left: cx, top: cy + 12 * s, scaleX: (184 * s) / 160, scaleY: (184 * s) / 160 });
    const handlePill = new fabric.Rect({
      left: cx, top: cy + 150 * s, width: 224 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.14)', blur: 12, offsetX: 0, offsetY: 4 }),
    });
    const handle = new fabric.IText('@yourbrand.ig', {
      left: cx, top: cy + 150 * s, fontFamily: 'Inter', fontSize: Math.round(15.5 * s), fontWeight: '800',
      fill: '#831843', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'แท็กสตอรี่รับส่วนลดพิเศษ!' : 'Tag us in your story!', {
      left: cx, top: cy + 190 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    canvas.add(card, kicker, topLabel, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(handlePill, handle, sub);
    positionQr(0, 12, 160);
  }

  // 17. Editorial Warm Stone Payment Poster (original)
  else if (templateId === 'editorial-pay') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 448 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ece6df', originX: 'center', originY: 'center',
    });
    const studioLabel = new fabric.IText(isThai ? 'สตูดิโอ · ชำระเงิน' : 'STUDIO · CHECKOUT', {
      left: cx, top: cy - 196 * s, fontFamily: 'Prompt', fontSize: Math.round(11 * s), fontWeight: '600',
      charSpacing: 160, fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    const topLine = new fabric.Rect({
      left: cx, top: cy - 178 * s, width: 248 * s, height: 1.5, fill: '#27272a', originX: 'center', originY: 'center',
    });
    const headline = new fabric.IText(isThai ? 'สแกนที่นี่\nเพื่อชำระเงิน' : 'Scan here\nfor payment', {
      left: cx, top: cy - 126 * s, fontFamily: 'Playfair Display', fontSize: Math.round(30 * s), fontWeight: '700',
      lineHeight: 1.05, textAlign: 'center', fill: '#18181b', originX: 'center', originY: 'center',
    });
    const qrCard = new fabric.Rect({
      left: cx, top: cy + 20 * s, width: 214 * s, height: 214 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', stroke: '#27272a', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(63,52,44,0.22)', blur: 18, offsetX: -14 * s, offsetY: 16 * s }),
    });
    const bottomLine = new fabric.Rect({
      left: cx, top: cy + 162 * s, width: 248 * s, height: 1.5, fill: '#27272a', originX: 'center', originY: 'center',
    });
    const note = new fabric.IText(isThai ? 'กรุณาตรวจสอบยอดเงินก่อนยืนยันการโอน' : 'PLEASE VERIFY AMOUNT BEFORE PAYING', {
      left: cx, top: cy + 188 * s, fontFamily: 'Sarabun', fontSize: Math.round(10.5 * s), fontWeight: '600',
      charSpacing: 80, fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    canvas.add(bg, studioLabel, topLine, headline, qrCard, bottomLine, note);
    positionQr(0, 20, 178);
  }

  // 18. Bold Geometric Monochrome Menu Flyer (original)
  else if (templateId === 'mono-grid-menu') {
    const outer = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 448 * s, rx: 18 * s, ry: 18 * s,
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const dec1 = new fabric.Circle({
      left: cx - 124 * s, top: cy - 186 * s, radius: 42 * s, fill: '#ffffff', opacity: 0.92, originX: 'center', originY: 'center',
    });
    const dec2 = new fabric.Rect({
      left: cx + 118 * s, top: cy - 150 * s, width: 70 * s, height: 34 * s, rx: 17 * s, ry: 17 * s, fill: '#ffffff', opacity: 0.92, originX: 'center', originY: 'center',
    });
    const dec3 = new fabric.Rect({
      left: cx - 118 * s, top: cy + 166 * s, width: 74 * s, height: 36 * s, rx: 18 * s, ry: 18 * s, fill: '#ffffff', opacity: 0.92, originX: 'center', originY: 'center',
    });
    const dec4 = new fabric.Circle({
      left: cx + 124 * s, top: cy + 184 * s, radius: 38 * s, fill: '#ffffff', opacity: 0.92, originX: 'center', originY: 'center',
    });
    const innerCard = new fabric.Rect({
      left: cx, top: cy, width: 274 * s, height: 394 * s, rx: 20 * s, ry: 20 * s,
      fill: '#ffffff', stroke: '#111827', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สแกนเลย' : 'SCAN ME', {
      left: cx, top: cy - 148 * s, fontFamily: 'Kanit', fontSize: Math.round(34 * s), fontWeight: '800',
      fill: '#111827', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'เพื่อเปิดดูเมนูอาหารของเรา' : 'TO VIEW OUR DIGITAL MENU', {
      left: cx, top: cy - 112 * s, fontFamily: 'Prompt', fontSize: Math.round(12.5 * s), fontWeight: '600',
      fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    const qrBox = new fabric.Rect({
      left: cx, top: cy + 20 * s, width: 222 * s, height: 222 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', stroke: '#111827', strokeWidth: 2.2, originX: 'center', originY: 'center',
    });
    const url = new fabric.IText('QREATING.APP', {
      left: cx, top: cy + 164 * s, fontFamily: 'Inter', fontSize: Math.round(11 * s), fontWeight: '700',
      charSpacing: 120, fill: '#18181b', originX: 'center', originY: 'center',
    });
    canvas.add(outer, dec1, dec2, dec3, dec4, innerCard, title, sub, qrBox, url);
    positionQr(0, 20, 186);
  }

  // 19. Two-Block Olive Checkout Standee (original)
  else if (templateId === 'olive-checkout') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 18 * s, ry: 18 * s,
      fill: '#e8e5dd', originX: 'center', originY: 'center',
    });
    const topBlock = new fabric.Rect({
      left: cx, top: cy - 166 * s, width: 288 * s, height: 84 * s, rx: 18 * s, ry: 18 * s,
      fill: '#5f7339', stroke: '#18181b', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const kicker = new fabric.IText(isThai ? 'ชำระเงินรวดเร็วไร้สัมผัส' : 'FAST CONTACTLESS CHECKOUT', {
      left: cx, top: cy - 186 * s, fontFamily: 'Prompt', fontSize: Math.round(11 * s), fontWeight: '700',
      fill: '#f7fee7', originX: 'center', originY: 'center',
    });
    const headline = new fabric.IText(isThai ? 'สแกนที่นี่' : 'SCAN HERE', {
      left: cx, top: cy - 154 * s, fontFamily: 'Kanit', fontSize: Math.round(30 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const bodyCard = new fabric.Rect({
      left: cx, top: cy + 44 * s, width: 288 * s, height: 326 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', stroke: '#18181b', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const innerFrame = new fabric.Rect({
      left: cx, top: cy + 14 * s, width: 248 * s, height: 238 * s, rx: 14 * s, ry: 14 * s,
      fill: '#ffffff', stroke: '#18181b', strokeWidth: 1.8, originX: 'center', originY: 'center',
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#18181b');
    if (corners) {
      corners.set({ left: cx, top: cy + 14 * s, scaleX: (218 * s) / 160, scaleY: (218 * s) / 160 });
    }
    const note = new fabric.IText(isThai ? 'ตรวจสอบชื่อบัญชีและยอดก่อนโอนทุกครั้ง' : 'CHECK AMOUNT BEFORE CONFIRMING PAYMENT', {
      left: cx, top: cy + 168 * s, fontFamily: 'Sarabun', fontSize: Math.round(11 * s), fontWeight: '700',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    canvas.add(bg, topBlock, kicker, headline, bodyCard, innerFrame);
    if (corners) canvas.add(corners);
    canvas.add(note);
    positionQr(0, 14, 178);
  }

  // 20. Sweet Pastel Thank-You Payment Card (original)
  else if (templateId === 'berry-sweet-pay') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 24 * s, ry: 24 * s,
      fill: '#ffd4d8', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สแกนคิวอาร์โค้ด' : 'SCAN QR CODE', {
      left: cx, top: cy - 178 * s, fontFamily: 'Mali', fontSize: Math.round(24 * s), fontWeight: '700',
      fill: '#881337', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'เพื่อชำระค่าบริการได้เลยค่ะ' : 'Quick & easy checkout here', {
      left: cx, top: cy - 144 * s, fontFamily: 'Mali', fontSize: Math.round(14 * s), fontWeight: '600',
      fill: '#9f1239', originX: 'center', originY: 'center',
    });
    const qrBack = new fabric.Rect({
      left: cx, top: cy - 4 * s, width: 198 * s, height: 198 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(225,85,100,0.2)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#e15564');
    if (corners) {
      corners.set({ left: cx, top: cy - 4 * s, scaleX: (224 * s) / 160, scaleY: (224 * s) / 160 });
    }
    const bubble = await spawnSvgSticker('speech-bubble', '#fffbeb');
    if (bubble) {
      bubble.set({ left: cx - 32 * s, top: cy + 160 * s, scaleX: (176 * s) / 160, scaleY: (82 * s) / 110, angle: -4 });
    }
    const thanks = new fabric.IText(isThai ? 'ขอบคุณ\nที่อุดหนุนค่ะ' : 'Thank you\nso much!', {
      left: cx - 30 * s, top: cy + 154 * s, fontFamily: 'Mali', fontSize: Math.round(15 * s), fontWeight: '700',
      textAlign: 'center', lineHeight: 1.15, fill: '#18181b', angle: -4, originX: 'center', originY: 'center',
    });
    const flower1 = await spawnSvgSticker('blossom', '#fb7185');
    if (flower1) flower1.set({ left: cx - 124 * s, top: cy - 184 * s, scaleX: 0.56 * s, scaleY: 0.56 * s });
    const flower2 = await spawnSvgSticker('blossom', '#fef9c3');
    if (flower2) flower2.set({ left: cx + 126 * s, top: cy - 150 * s, scaleX: 0.5 * s, scaleY: 0.5 * s });
    const heart = await spawnSvgSticker('heart', '#e11d48');
    if (heart) heart.set({ left: cx + 96 * s, top: cy + 152 * s, scaleX: 0.65 * s, scaleY: 0.65 * s, angle: 12 });
    canvas.add(bg, title, sub, qrBack);
    if (corners) canvas.add(corners);
    if (bubble) canvas.add(bubble);
    canvas.add(thanks);
    if (flower1) canvas.add(flower1);
    if (flower2) canvas.add(flower2);
    if (heart) canvas.add(heart);
    positionQr(0, -4, 174);
  }

  // 21. Retro Organic Order Poster (original)
  else if (templateId === 'retro-blob-order') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 18 * s, ry: 18 * s,
      fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    const blob = await spawnSvgSticker('cloud-blob', '#0f4c24');
    if (blob) {
      blob.set({ left: cx, top: cy, scaleX: (304 * s) / 200, scaleY: (418 * s) / 240 });
    }
    const burst1 = await spawnSvgSticker('starburst', '#0f4c24');
    if (burst1) burst1.set({ left: cx - 126 * s, top: cy - 188 * s, scaleX: 0.34 * s, scaleY: 0.34 * s });
    const burst2 = await spawnSvgSticker('starburst', '#0f4c24');
    if (burst2) burst2.set({ left: cx + 126 * s, top: cy + 188 * s, scaleX: 0.34 * s, scaleY: 0.34 * s });
    const topWord = new fabric.IText(isThai ? 'สแกน' : 'SCAN', {
      left: cx, top: cy - 158 * s, fontFamily: 'Kanit', fontSize: Math.round(42 * s), fontWeight: '800',
      fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    const bottomWord = new fabric.IText(isThai ? 'ที่นี่เลย' : 'HERE', {
      left: cx, top: cy - 86 * s, fontFamily: 'Kanit', fontSize: Math.round(40 * s), fontWeight: '800',
      fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    const pill = new fabric.Rect({
      left: cx, top: cy - 122 * s, width: 178 * s, height: 32 * s, rx: 16 * s, ry: 16 * s,
      fill: '#0f4c24', stroke: '#f7f5dc', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const pillText = new fabric.IText(isThai ? 'สั่งอาหาร & ชำระเงิน' : 'ORDER & PAYMENT', {
      left: cx, top: cy - 122 * s, fontFamily: 'Prompt', fontSize: Math.round(11.5 * s), fontWeight: '700',
      fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    const qrCard = new fabric.Rect({
      left: cx, top: cy + 52 * s, width: 204 * s, height: 204 * s, rx: 22 * s, ry: 22 * s,
      fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    const url = new fabric.IText('QREATING.APP', {
      left: cx, top: cy + 178 * s, fontFamily: 'Inter', fontSize: Math.round(11 * s), fontWeight: '700',
      charSpacing: 110, fill: '#f7f5dc', originX: 'center', originY: 'center',
    });
    canvas.add(bg);
    if (blob) canvas.add(blob);
    if (burst1) canvas.add(burst1);
    if (burst2) canvas.add(burst2);
    canvas.add(topWord, bottomWord, pill, pillText, qrCard, url);
    positionQr(0, 52, 176);
  }

  // 22. Boutique Curve Payment Flyer (original)
  else if (templateId === 'rose-arch-pay') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 18 * s, ry: 18 * s,
      fill: '#faf6f5', originX: 'center', originY: 'center',
    });
    const wave = await spawnSvgSticker('wave-curve', '#e7d2ce');
    if (wave) {
      wave.set({ left: cx, top: cy + 148 * s, scaleX: (326 * s) / 320, scaleY: (162 * s) / 110 });
    }
    const divider = await spawnSvgSticker('ornament-divider', '#52525b');
    if (divider) {
      divider.set({ left: cx, top: cy - 196 * s, scaleX: (260 * s) / 220, scaleY: 0.9 * s });
    }
    const h1 = new fabric.IText(isThai ? 'สแกนที่นี่' : 'SCAN', {
      left: cx, top: cy - 150 * s, fontFamily: 'Playfair Display', fontSize: Math.round(34 * s), fontWeight: '700',
      charSpacing: 80, fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    const h2 = new fabric.IText(isThai ? 'สำหรับชำระเงิน' : 'Here', {
      left: cx, top: cy - 110 * s, fontFamily: 'Sriracha', fontSize: Math.round(24 * s),
      fill: '#52525b', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'พร้อมเพย์ · โอนเงินสะดวก' : 'FOR PAYMENT', {
      left: cx, top: cy - 78 * s, fontFamily: 'Prompt', fontSize: Math.round(11 * s), fontWeight: '600',
      charSpacing: 160, fill: '#71717a', originX: 'center', originY: 'center',
    });
    const qrCard = new fabric.Rect({
      left: cx, top: cy + 44 * s, width: 196 * s, height: 196 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(120,80,85,0.16)', blur: 20, offsetX: 0, offsetY: 10 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#d49aa5');
    if (corners) {
      corners.set({ left: cx, top: cy + 44 * s, scaleX: (176 * s) / 160, scaleY: (176 * s) / 160 });
    }
    const foot = new fabric.IText(isThai ? 'กรุณาตรวจสอบยอดเงินก่อนชำระ' : 'VERIFY AMOUNT BEFORE PAYING', {
      left: cx, top: cy + 178 * s, fontFamily: 'Sarabun', fontSize: Math.round(11 * s), fontWeight: '600',
      charSpacing: 90, fill: '#3f3f46', originX: 'center', originY: 'center',
    });
    canvas.add(bg);
    if (wave) canvas.add(wave);
    if (divider) canvas.add(divider);
    canvas.add(h1, h2, sub, qrCard);
    if (corners) canvas.add(corners);
    canvas.add(foot);
    positionQr(0, 44, 154);
  }

  // 23. Campaign & Announcement Megaphone Card (original)
  else if (templateId === 'civic-megaphone') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 344 * s, height: 344 * s, rx: 22 * s, ry: 22 * s,
      fill: '#eef2f9', originX: 'center', originY: 'center',
    });
    const wave = await spawnSvgSticker('wave-curve', '#2556a8');
    if (wave) {
      wave.set({ left: cx, top: cy + 114 * s, scaleX: (344 * s) / 320, scaleY: (122 * s) / 110 });
    }
    const headline = new fabric.IText(isThai ? 'ร่วมกิจกรรมง่ายขึ้น\nแค่สแกนเลย!' : 'Join the event\nin one quick scan!', {
      left: cx, top: cy - 108 * s, fontFamily: 'Prompt', fontSize: Math.round(24 * s), fontWeight: '800',
      textAlign: 'center', lineHeight: 1.18, fill: '#1e3a8a', originX: 'center', originY: 'center',
    });
    const mega = await spawnSvgSticker('megaphone', '#1d4ed8');
    if (mega) {
      mega.set({ left: cx - 90 * s, top: cy + 28 * s, scaleX: 1.55 * s, scaleY: 1.55 * s, angle: -18 });
    }
    const qrBack = new fabric.Rect({
      left: cx + 58 * s, top: cy + 24 * s, width: 148 * s, height: 148 * s, rx: 14 * s, ry: 14 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(30,58,138,0.18)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนเพื่อเริ่มต้นใช้งาน' : 'Scan to get started', {
      left: cx + 56 * s, top: cy + 126 * s, fontFamily: 'Prompt', fontSize: Math.round(13.5 * s), fontWeight: '700',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    canvas.add(bg);
    if (wave) canvas.add(wave);
    canvas.add(headline);
    if (mega) canvas.add(mega);
    canvas.add(qrBack, cta);
    positionQr(58, 24, 130);
  }

  // 24. Pop Sticker Tilted Badge (original)
  else if (templateId === 'pop-sticker-scan') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 344 * s, height: 344 * s, rx: 24 * s, ry: 24 * s,
      fill: '#959dc4', originX: 'center', originY: 'center',
    });
    const topSub = new fabric.IText(isThai ? 'เพิ่งมาครั้งแรกใช่ไหม?' : 'NEW AROUND HERE?', {
      left: cx, top: cy - 126 * s, fontFamily: 'Kanit', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#ffffff', stroke: '#1b3563', strokeWidth: 2.5, paintFirst: 'stroke', originX: 'center', originY: 'center',
    });
    const bigHead = new fabric.IText(isThai ? 'สแกนเลย!' : 'SCAN NOW!', {
      left: cx, top: cy - 86 * s, fontFamily: 'Kanit', fontSize: Math.round(40 * s), fontWeight: '800',
      fill: '#ffffff', stroke: '#1b3563', strokeWidth: 4, paintFirst: 'stroke', originX: 'center', originY: 'center',
    });
    const burst = await spawnSvgSticker('starburst', '#1b3563');
    if (burst) {
      burst.set({ left: cx - 76 * s, top: cy + 28 * s, scaleX: (116 * s) / 120, scaleY: (116 * s) / 120 });
    }
    const burstTxt = new fabric.IText(isThai ? 'สแกน\nตรงนี้' : 'Scan\nthis', {
      left: cx - 76 * s, top: cy + 28 * s, fontFamily: 'Sriracha', fontSize: Math.round(18 * s),
      textAlign: 'center', lineHeight: 1.05, fill: '#fef9c3', angle: -8, originX: 'center', originY: 'center',
    });
    const qrBacking = new fabric.Rect({
      left: cx + 62 * s, top: cy + 28 * s, width: 138 * s, height: 138 * s, rx: 10 * s, ry: 10 * s,
      fill: '#fef9c3', angle: 5, originX: 'center', originY: 'center',
    });
    const tape = new fabric.Rect({
      left: cx, top: cy + 128 * s, width: 210 * s, height: 32 * s, rx: 4 * s, ry: 4 * s,
      fill: '#ffffff', angle: 3, originX: 'center', originY: 'center',
    });
    const tapeTxt = new fabric.IText('qreating.app', {
      left: cx, top: cy + 128 * s, fontFamily: 'Prompt', fontSize: Math.round(13.5 * s), fontWeight: '700',
      fill: '#1b3563', angle: 3, originX: 'center', originY: 'center',
    });
    canvas.add(bg, topSub, bigHead);
    if (burst) canvas.add(burst);
    canvas.add(burstTxt, qrBacking, tape, tapeTxt);
    positionQr(62, 28, 120);
    if (liveQr) {
      liveQr.set({ angle: 5 });
      liveQr.setCoords();
    }
  }

  // 25. 4-Sided Amber Square Sticker (original)
  else if (templateId === 'amber-square-frame') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 344 * s, height: 344 * s, rx: 24 * s, ry: 24 * s,
      fill: '#facc15', originX: 'center', originY: 'center',
    });
    const outerCorners = await spawnSvgSticker('scan-corners', '#1f2937');
    if (outerCorners) {
      outerCorners.set({ left: cx, top: cy, scaleX: (302 * s) / 160, scaleY: (302 * s) / 160 });
    }
    const centerCard = new fabric.Rect({
      left: cx, top: cy, width: 234 * s, height: 234 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const innerCorners = await spawnSvgSticker('scan-corners', '#facc15');
    if (innerCorners) {
      innerCorners.set({ left: cx, top: cy, scaleX: (204 * s) / 160, scaleY: (204 * s) / 160 });
    }
    const edgeLabel = isThai ? 'สแกนที่นี่' : 'SCAN HERE';
    const topT = new fabric.IText(edgeLabel, {
      left: cx, top: cy - 144 * s, fontFamily: 'Kanit', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#1f2937', originX: 'center', originY: 'center',
    });
    const botT = new fabric.IText(edgeLabel, {
      left: cx, top: cy + 144 * s, fontFamily: 'Kanit', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#1f2937', originX: 'center', originY: 'center',
    });
    const leftT = new fabric.IText(edgeLabel, {
      left: cx - 144 * s, top: cy, fontFamily: 'Kanit', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#1f2937', angle: -90, originX: 'center', originY: 'center',
    });
    const rightT = new fabric.IText(edgeLabel, {
      left: cx + 144 * s, top: cy, fontFamily: 'Kanit', fontSize: Math.round(17 * s), fontWeight: '800',
      fill: '#1f2937', angle: 90, originX: 'center', originY: 'center',
    });
    canvas.add(bg);
    if (outerCorners) canvas.add(outerCorners);
    canvas.add(centerCard);
    if (innerCorners) canvas.add(innerCorners);
    canvas.add(topT, botT, leftT, rightT);
    positionQr(0, 0, 168);
  }

  // 26. Minimal Horizontal Split Brand Card (original)
  else if (templateId === 'split-brand-card') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 386 * s, height: 224 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ffffff', stroke: '#e4e4e7', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.08)', blur: 20, offsetX: 0, offsetY: 8 }),
    });
    const vLine = new fabric.Rect({
      left: cx + 44 * s, top: cy - 22 * s, width: 1.8, height: 142 * s, fill: '#18181b', originX: 'center', originY: 'center',
    });
    const hLine = new fabric.Rect({
      left: cx, top: cy + 52 * s, width: 332 * s, height: 1.8, fill: '#18181b', originX: 'center', originY: 'center',
    });
    const headline = new fabric.IText(isThai ? 'พื้นที่สำหรับ\nหัวเรื่องเด่น\nของแบรนด์คุณ' : 'Your bold\nbrand headline\ngoes right here', {
      left: cx - 72 * s, top: cy - 22 * s, fontFamily: 'Kanit', fontSize: Math.round(24 * s), fontWeight: '800',
      lineHeight: 1.12, fill: '#18181b', originX: 'center', originY: 'center',
    });
    const qrCap = new fabric.IText(isThai ? 'สแกนดูรายละเอียด' : 'Scan for details', {
      left: cx + 114 * s, top: cy - 72 * s, fontFamily: 'Prompt', fontSize: Math.round(11 * s), fontWeight: '600',
      fill: '#27272a', originX: 'center', originY: 'center',
    });
    const footLeft = new fabric.IText(isThai ? 'คำอธิบายสั้นๆ ที่นี่' : 'Short tagline here', {
      left: cx - 96 * s, top: cy + 80 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '600',
      fill: '#52525b', originX: 'center', originY: 'center',
    });
    const footRight = new fabric.IText(isThai ? 'แบรนด์ของคุณ' : 'YOUR BRAND', {
      left: cx + 106 * s, top: cy + 80 * s, fontFamily: 'Prompt', fontSize: Math.round(12.5 * s), fontWeight: '700',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    canvas.add(card, vLine, hLine, headline, qrCap, footLeft, footRight);
    positionQr(114, -4, 96);
  }

  // 27. Pastel Sky Bank Transfer Standee (original — editable Account Name & Number pills)
  else if (templateId === 'pastel-bank-pay') {
    const outer = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 458 * s, rx: 22 * s, ry: 22 * s,
      fill: '#b7d3ec', originX: 'center', originY: 'center',
    });
    const card = new fabric.Rect({
      left: cx, top: cy, width: 274 * s, height: 406 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const star1 = await spawnSvgSticker('star', '#ffffff');
    if (star1) star1.set({ left: cx - 126 * s, top: cy - 208 * s, scaleX: 0.34 * s, scaleY: 0.34 * s });
    const star2 = await spawnSvgSticker('sparkle', '#ffffff');
    if (star2) star2.set({ left: cx + 132 * s, top: cy - 188 * s, scaleX: 0.36 * s, scaleY: 0.36 * s });
    const star3 = await spawnSvgSticker('star', '#ffffff');
    if (star3) star3.set({ left: cx - 134 * s, top: cy + 196 * s, scaleX: 0.32 * s, scaleY: 0.32 * s });
    const shopName = new fabric.IText(isThai ? 'ร้านของคุณ' : 'YOUR SHOP NAME', {
      left: cx, top: cy - 172 * s, fontFamily: 'Prompt', fontSize: Math.round(14 * s), fontWeight: '700',
      fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    const scanBig = new fabric.IText('SCAN', {
      left: cx, top: cy - 138 * s, fontFamily: 'Inter', fontSize: Math.round(34 * s), fontWeight: '800',
      fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    const subPay = new fabric.IText(isThai ? 'เพื่อชำระเงิน' : 'TO PAY NOW', {
      left: cx, top: cy - 106 * s, fontFamily: 'Prompt', fontSize: Math.round(14 * s), fontWeight: '700',
      charSpacing: 140, fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 4 * s, width: 178 * s, height: 178 * s, rx: 18 * s, ry: 18 * s,
      fill: '#dbeafe', originX: 'center', originY: 'center',
    });
    const corners = await spawnSvgSticker('scan-corners', '#2b4a8c');
    if (corners) {
      corners.set({ left: cx, top: cy - 4 * s, scaleX: (164 * s) / 160, scaleY: (164 * s) / 160 });
    }
    const pill1 = new fabric.Rect({
      left: cx, top: cy + 114 * s, width: 222 * s, height: 26 * s, rx: 13 * s, ry: 13 * s,
      fill: '#ffffff', stroke: '#2b4a8c', strokeWidth: 1.4, originX: 'center', originY: 'center',
    });
    const accName = new fabric.IText(isThai ? 'ชื่อบัญชี : สมชาย ใจดี' : 'Account : Alex Morgan', {
      left: cx, top: cy + 114 * s, fontFamily: 'Sarabun', fontSize: Math.round(12 * s), fontWeight: '700',
      fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    const pill2 = new fabric.Rect({
      left: cx, top: cy + 146 * s, width: 222 * s, height: 26 * s, rx: 13 * s, ry: 13 * s,
      fill: '#ffffff', stroke: '#2b4a8c', strokeWidth: 1.4, originX: 'center', originY: 'center',
    });
    const accNo = new fabric.IText(isThai ? 'เลขบัญชี : 123-456-7890' : 'No. : 123-456-7890', {
      left: cx, top: cy + 146 * s, fontFamily: 'Sarabun', fontSize: Math.round(12 * s), fontWeight: '700',
      fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    const thanks = new fabric.IText('THANK YOU!', {
      left: cx, top: cy + 180 * s, fontFamily: 'Inter', fontSize: Math.round(15 * s), fontWeight: '800',
      fill: '#2b4a8c', originX: 'center', originY: 'center',
    });
    canvas.add(outer, card);
    if (star1) canvas.add(star1);
    if (star2) canvas.add(star2);
    if (star3) canvas.add(star3);
    canvas.add(shopName, scanBig, subPay, qrPlate);
    if (corners) canvas.add(corners);
    canvas.add(pill1, accName, pill2, accNo, thanks);
    positionQr(0, -4, 146);
  }

  // 28. Emerald Satisfaction Survey Standee (original)
  else if (templateId === 'emerald-survey') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 22 * s, ry: 22 * s,
      fill: '#ecfdf5', stroke: '#a7f3d0', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const footBand = new fabric.Rect({
      left: cx, top: cy + 178 * s, width: 326 * s, height: 96 * s, rx: 0, ry: 0,
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const badge = await spawnSvgSticker('badge-check', '#0f766e');
    if (badge) badge.set({ left: cx - 54 * s, top: cy - 196 * s, scaleX: 0.38 * s, scaleY: 0.38 * s });
    const brand = new fabric.IText(isThai ? 'ศูนย์บริการลูกค้า' : 'CUSTOMER CARE', {
      left: cx + 14 * s, top: cy - 196 * s, fontFamily: 'Prompt', fontSize: Math.round(13 * s), fontWeight: '700',
      fill: '#065f46', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'แบบประเมิน\nความพึงพอใจ' : 'Customer\nSatisfaction', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(28 * s), fontWeight: '800',
      lineHeight: 1.08, textAlign: 'center', fill: '#064e3b', stroke: '#ffffff', strokeWidth: 4, paintFirst: 'stroke',
      originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกน QR Code เพื่อร่วมให้คะแนนบริการ' : 'Scan QR Code to share your feedback', {
      left: cx, top: cy - 84 * s, fontFamily: 'Sarabun', fontSize: Math.round(12.5 * s), fontWeight: '700',
      fill: '#065f46', originX: 'center', originY: 'center',
    });
    const qrFrame = new fabric.Rect({
      left: cx, top: cy + 32 * s, width: 204 * s, height: 204 * s, rx: 26 * s, ry: 26 * s,
      fill: '#ffffff', stroke: '#10b981', strokeWidth: 10 * s, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(6,95,70,0.16)', blur: 18, offsetX: 0, offsetY: 8 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#065f46');
    if (corners) {
      corners.set({ left: cx, top: cy + 32 * s, scaleX: (176 * s) / 160, scaleY: (176 * s) / 160 });
    }
    const thanks = new fabric.IText(isThai ? 'ขอบคุณที่ร่วมแสดงความคิดเห็น' : 'Thank you for your feedback!', {
      left: cx, top: cy + 162 * s, fontFamily: 'Prompt', fontSize: Math.round(14.5 * s), fontWeight: '700',
      fill: '#064e3b', originX: 'center', originY: 'center',
    });
    const contact = new fabric.IText('02-123-4567  ·  @yourbrand', {
      left: cx, top: cy + 194 * s, fontFamily: 'Inter', fontSize: Math.round(11.5 * s), fontWeight: '600',
      fill: '#0f766e', originX: 'center', originY: 'center',
    });
    canvas.add(bg, footBand);
    if (badge) canvas.add(badge);
    canvas.add(brand, title, sub, qrFrame);
    if (corners) canvas.add(corners);
    canvas.add(thanks, contact);
    positionQr(0, 32, 152);
  }

  // 29. Sunshine Feedback Standee (original)
  else if (templateId === 'sunshine-feedback') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 452 * s, rx: 20 * s, ry: 20 * s,
      fill: '#ffffff', stroke: '#fde68a', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const bottomStrip = new fabric.Rect({
      left: cx, top: cy + 198 * s, width: 326 * s, height: 56 * s, rx: 0, ry: 0,
      fill: '#fde047', originX: 'center', originY: 'center',
    });
    const thumb = await spawnSvgSticker('thumbs-up', '#f59e0b');
    if (thumb) thumb.set({ left: cx, top: cy - 196 * s, scaleX: 0.56 * s, scaleY: 0.56 * s });
    const title = new fabric.IText(isThai ? 'แบบประเมิน\nความพึงพอใจ' : 'RATE YOUR\nEXPERIENCE', {
      left: cx, top: cy - 134 * s, fontFamily: 'Kanit', fontSize: Math.round(28 * s), fontWeight: '800',
      lineHeight: 1.05, textAlign: 'center', fill: '#18181b', originX: 'center', originY: 'center',
    });
    const yellowPanel = new fabric.Rect({
      left: cx, top: cy + 36 * s, width: 256 * s, height: 248 * s, rx: 16 * s, ry: 16 * s,
      fill: '#fef08a', stroke: '#facc15', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const pill = new fabric.Rect({
      left: cx, top: cy - 86 * s, width: 168 * s, height: 34 * s, rx: 17 * s, ry: 17 * s,
      fill: '#facc15', stroke: '#ffffff', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const pillText = new fabric.IText('SCAN QR CODE', {
      left: cx, top: cy - 86 * s, fontFamily: 'Inter', fontSize: Math.round(12.5 * s), fontWeight: '800',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'ความคิดเห็นของคุณช่วยให้เราพัฒนาดีขึ้น' : 'Your voice helps us serve you better', {
      left: cx, top: cy - 54 * s, fontFamily: 'Sarabun', fontSize: Math.round(11.5 * s), fontWeight: '700',
      fill: '#422006', originX: 'center', originY: 'center',
    });
    const qrWhite = new fabric.Rect({
      left: cx, top: cy + 54 * s, width: 186 * s, height: 186 * s, rx: 12 * s, ry: 12 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const corners = await spawnSvgSticker('scan-corners-sharp', '#18181b');
    if (corners) {
      corners.set({ left: cx, top: cy + 54 * s, scaleX: (164 * s) / 160, scaleY: (164 * s) / 160 });
    }
    const thanks = new fabric.IText(isThai ? 'ขอบคุณที่ร่วมแสดงความคิดเห็น' : 'THANK YOU FOR YOUR FEEDBACK', {
      left: cx, top: cy + 190 * s, fontFamily: 'Kanit', fontSize: Math.round(14.5 * s), fontWeight: '800',
      fill: '#18181b', originX: 'center', originY: 'center',
    });
    const handle = new fabric.IText('@yourbrand', {
      left: cx, top: cy + 212 * s, fontFamily: 'Inter', fontSize: Math.round(11 * s), fontWeight: '600',
      fill: '#422006', originX: 'center', originY: 'center',
    });
    canvas.add(bg, bottomStrip);
    if (thumb) canvas.add(thumb);
    canvas.add(title, yellowPanel, pill, pillText, sub, qrWhite);
    if (corners) canvas.add(corners);
    canvas.add(thanks, handle);
    positionQr(0, 54, 146);
  }

  // 30. Ribbon VIP Promo Card (original)
  else if (templateId === 'ribbon-vip-promo') {
    const bg = new fabric.Rect({
      left: cx, top: cy, width: 326 * s, height: 446 * s, rx: 24 * s, ry: 24 * s,
      fill: '#fff7ed', stroke: '#fb923c', strokeWidth: 2.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(194,65,12,0.14)', blur: 22, offsetX: 0, offsetY: 10 }),
    });
    const ribbon = await spawnSvgSticker('ribbon-banner', '#c2410c');
    if (ribbon) {
      ribbon.set({ left: cx, top: cy - 166 * s, scaleX: (262 * s) / 220, scaleY: (56 * s) / 56 });
    }
    const ribbonText = new fabric.IText(isThai ? 'สิทธิพิเศษสมาชิก' : 'SPECIAL OFFER', {
      left: cx, top: cy - 169 * s, fontFamily: 'Prompt', fontSize: Math.round(16 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const qrCard = new fabric.Rect({
      left: cx, top: cy - 6 * s, width: 214 * s, height: 214 * s, rx: 20 * s, ry: 20 * s,
      fill: '#ffffff', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.08)', blur: 14, offsetX: 0, offsetY: 6 }),
    });
    const corners = await spawnSvgSticker('scan-corners', '#ea580c');
    if (corners) {
      corners.set({ left: cx, top: cy - 6 * s, scaleX: (192 * s) / 160, scaleY: (192 * s) / 160 });
    }
    const gift = await spawnSvgSticker('gift', '#c2410c');
    if (gift) gift.set({ left: cx - 104 * s, top: cy + 148 * s, scaleX: 0.62 * s, scaleY: 0.62 * s });
    const cta = new fabric.IText(isThai ? 'สแกนรับคูปองส่วนลด!' : 'SCAN FOR REWARD!', {
      left: cx + 18 * s, top: cy + 138 * s, fontFamily: 'Kanit', fontSize: Math.round(19 * s), fontWeight: '800',
      fill: '#9a3412', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'ใช้ได้ทันทีที่หน้าร้าน' : 'Redeem instantly in store', {
      left: cx + 18 * s, top: cy + 164 * s, fontFamily: 'Sarabun', fontSize: Math.round(12.5 * s), fontWeight: '600',
      fill: '#c2410c', originX: 'center', originY: 'center',
    });
    canvas.add(bg);
    if (ribbon) canvas.add(ribbon);
    canvas.add(ribbonText, qrCard);
    if (corners) canvas.add(corners);
    if (gift) canvas.add(gift);
    canvas.add(cta, sub);
    positionQr(0, -6, 170);
  }

  // =========================================================================
  // THAI HERITAGE (ชุดไทย) 10 DECONSTRUCTABLE MUSEUM-GRADE TEMPLATES
  // Pure woven Thai silk base + separately movable/resizable photorealistic
  // transparent ornaments (24K gold leaf, pleated Sabai, pearls, Praewa, Mudmee)
  // =========================================================================

  // T1. จักรพรรดิ (Chakkraphat - ลายรดน้ำทองคำเปลว แยกกรอบทองกับพื้นดำลงรักได้ 100%)
  else if (templateId === 'thai-chakkraphat') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-obsidian.jpg',
      W, H, 18 * s, 'rgba(0,0,0,0.48)', '#141414'
    );
    const goldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/kanok-frame-gold.webp',
      cx, cy, W, H, false, false, 18 * s
    );
    const kicker = new fabric.IText('ROYAL THAI HERITAGE', {
      left: cx, top: cy - 134 * s, fontFamily: 'Inter', fontSize: Math.round(8 * s), fontWeight: '700',
      charSpacing: 220, fill: '#d4af37', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยจักรพรรดิ' : 'CHAKKRAPHAT', {
      left: cx, top: cy - 108 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(21 * s), fontWeight: '700',
      fill: '#f5d77f', originX: 'center', originY: 'center',
    });
    const qrBorder = new fabric.Rect({
      left: cx, top: cy + 8 * s, width: 174 * s, height: 174 * s, rx: 12 * s, ry: 12 * s,
      fill: '#111111', stroke: '#e5c158', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(229,193,88,0.22)', blur: 18, offsetX: 0, offsetY: 0 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนเพื่อเปิดลิงก์' : 'SCAN TO OPEN LINK', {
      left: cx, top: cy + 124 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 110, fill: '#f5d77f', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (goldFrame) canvas.add(goldFrame);
    canvas.add(kicker, title, qrBorder, cta);
    positionQr(0, 8, 152);
  }

  // T2. จักรี (Chakri Elegance — ผ้าไหมงาช้างแชมเปญ + กรอบกนกยกทอง & ยอดบัว + เชิงซิ่นดอกพิกุลแยกชิ้น)
  else if (templateId === 'thai-chakri') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-ivory.jpg',
      W, H, 20 * s, 'rgba(59,40,24,0.18)', '#faf6ee'
    );
    const goldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/chakri-frame-gold.webp',
      cx, cy, W, H, false, false, 20 * s
    );
    const hemBot = await spawnOrnamentImage(
      '/assets/thai-ornaments/chakri-hem-gold.webp',
      cx, cy + 164 * s, W, 104 * s, false, false, 16 * s
    );
    const kicker = new fabric.IText('CHAKRI ELEGANCE', {
      left: cx, top: cy - 156 * s, fontFamily: 'Inter', fontSize: Math.round(8.5 * s), fontWeight: '700',
      charSpacing: 220, fill: '#9d7634', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยจักรี' : 'Thai Chakri', {
      left: cx, top: cy - 126 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(25 * s), fontWeight: '700',
      fill: '#3b2818', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 12 * s, width: 184 * s, height: 184 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ffffff', stroke: '#d6bc8b', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(59,40,24,0.14)', blur: 18, offsetX: 0, offsetY: 7 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนเพื่อเข้าชมรายละเอียด' : 'SCAN TO EXPLORE', {
      left: cx, top: cy + 98 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 80, fill: '#4a321c', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (goldFrame) canvas.add(goldFrame);
    if (hemBot) canvas.add(hemBot);
    canvas.add(kicker, title, qrPlate, cta);
    positionQr(0, -12, 160);
  }

  // T3. ศิวาลัย (Siwalai Royal — แดงชาด + กรอบลายรดน้ำทองคำเปลวแยกชิ้น)
  else if (templateId === 'thai-siwalai') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-crimson.jpg',
      W, H, 18 * s, 'rgba(79,14,14,0.42)', '#6e1619'
    );
    const goldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/kanok-frame-gold.webp',
      cx, cy, W, H, false, false, 18 * s
    );
    const kicker = new fabric.IText('ROYAL SIWALAI', {
      left: cx, top: cy - 134 * s, fontFamily: 'Inter', fontSize: Math.round(8 * s), fontWeight: '700',
      charSpacing: 220, fill: '#f2d272', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยศิวาลัย' : 'SIWALAI', {
      left: cx, top: cy - 108 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(22 * s), fontWeight: '700',
      charSpacing: 60, fill: '#fde68a', originX: 'center', originY: 'center',
    });
    const qrBox = new fabric.Rect({
      left: cx, top: cy + 8 * s, width: 174 * s, height: 174 * s, rx: 12 * s, ry: 12 * s,
      fill: '#6e1619', stroke: '#f2d272', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(242,210,114,0.2)', blur: 18, offsetX: 0, offsetY: 0 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนคิวอาร์โค้ดที่นี่' : 'SCAN QR CODE HERE', {
      left: cx, top: cy + 124 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 100, fill: '#fde68a', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (goldFrame) canvas.add(goldFrame);
    canvas.add(kicker, title, qrBox, cta);
    positionQr(0, 8, 152);
  }

  // T4. บรมพิมาน (Boromphiman Classic — ไหมน้ำเงินคราม + กรอบประจำยามและเชิงซิ่นยกทอง 1:1 แยกชิ้น)
  else if (templateId === 'thai-boromphiman') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-navy.jpg',
      W, H, 18 * s, 'rgba(15,25,45,0.44)', '#182745'
    );
    const goldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/boromphiman-frame-gold.webp',
      cx, cy, W, H, false, false, 18 * s
    );
    const kicker = new fabric.IText('ROYAL BOROMPHIMAN', {
      left: cx, top: cy - 146 * s, fontFamily: 'Inter', fontSize: Math.round(8 * s), fontWeight: '700',
      charSpacing: 220, fill: '#dfc78c', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยบรมพิมาน' : 'BOROMPHIMAN', {
      left: cx, top: cy - 118 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(22 * s), fontWeight: '700',
      charSpacing: 50, fill: '#f3e1b4', originX: 'center', originY: 'center',
    });
    const qrBox = new fabric.Rect({
      left: cx, top: cy - 4 * s, width: 180 * s, height: 180 * s, rx: 12 * s, ry: 12 * s,
      fill: '#132444', stroke: '#dfc78c', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(223,199,140,0.18)', blur: 18, offsetX: 0, offsetY: 0 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนเพื่อเชื่อมต่อ' : 'SCAN TO CONNECT', {
      left: cx, top: cy + 114 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 120, fill: '#f3e5c3', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (goldFrame) canvas.add(goldFrame);
    canvas.add(kicker, title, qrBox, cta);
    positionQr(0, -4, 158);
  }

  // T5. ดุสิต (Dusit Modern — ไหมชมพูกลีบบัว + มุมปักดอกพิกุลและไข่มุกบน-ล่างแท้ 4 มุมแยกชิ้น)
  else if (templateId === 'thai-dusit') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-rose.jpg',
      W, H, 22 * s, 'rgba(166,93,106,0.2)', '#f4e4e7'
    );
    const cTL = await spawnOrnamentImage('/assets/thai-ornaments/pikul-pearl-corner.webp', cx - 86 * s, cy - 129 * s, 148 * s);
    const cTR = await spawnOrnamentImage('/assets/thai-ornaments/pikul-pearl-corner.webp', cx + 86 * s, cy - 129 * s, 148 * s, undefined, true, false);
    const cBL = await spawnOrnamentImage('/assets/thai-ornaments/dusit-bot-corner.webp', cx - 85 * s, cy + 129 * s, 150 * s);
    const cBR = await spawnOrnamentImage('/assets/thai-ornaments/dusit-bot-corner.webp', cx + 85 * s, cy + 129 * s, 150 * s, undefined, true, false);

    const kicker = new fabric.IText('DUSIT COUTURE', {
      left: cx, top: cy - 146 * s, fontFamily: 'Inter', fontSize: Math.round(8.5 * s), fontWeight: '700',
      charSpacing: 220, fill: '#9c5261', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยดุสิต' : 'Thai Dusit', {
      left: cx, top: cy - 116 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(25 * s), fontWeight: '700',
      fill: '#6e3440', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 6 * s, width: 192 * s, height: 192 * s, rx: 18 * s, ry: 18 * s,
      fill: '#ffffff', stroke: '#e5c6cd', strokeWidth: 1.4, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(166,93,106,0.18)', blur: 20, offsetX: 0, offsetY: 8 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนที่นี่ด้วยกล้องมือถือ' : 'SCAN WITH YOUR CAMERA', {
      left: cx, top: cy + 132 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 100, fill: '#7d3a48', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (cTL) canvas.add(cTL);
    if (cTR) canvas.add(cTR);
    if (cBL) canvas.add(cBL);
    if (cBR) canvas.add(cBR);
    canvas.add(kicker, title, qrPlate, cta);
    positionQr(0, 6, 166);
  }

  // T6. จิตรลดา (Chitralada Clean — ไหมเขียวศิลาดล + กรอบตัดมุมและเชิงยกดอกมรกต 1:1 แยกชิ้น)
  else if (templateId === 'thai-chitralada') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-celadon.jpg',
      W, H, 18 * s, 'rgba(36,66,58,0.22)', '#e4efe9'
    );
    const emeraldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/chitralada-frame-emerald.webp',
      cx, cy, W, H, false, false, 18 * s
    );
    const kicker = new fabric.IText('CHITRALADA · CELADON', {
      left: cx, top: cy - 160 * s, fontFamily: 'Inter', fontSize: Math.round(8.5 * s), fontWeight: '700',
      charSpacing: 200, fill: '#2c5247', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชุดไทยจิตรลดา' : 'Chitralada', {
      left: cx, top: cy - 130 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(24 * s), fontWeight: '700',
      fill: '#1b3830', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 14 * s, width: 184 * s, height: 184 * s, rx: 14 * s, ry: 14 * s,
      fill: '#ffffff', stroke: '#87a99c', strokeWidth: 1.4, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(27,56,48,0.14)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 102 * s, width: 162 * s, height: 32 * s, rx: 16 * s, ry: 16 * s,
      fill: '#1d4036', originX: 'center', originY: 'center',
    });
    const cta = new fabric.IText(isThai ? 'สแกนเลย' : 'SCAN NOW', {
      left: cx, top: cy + 102 * s, fontFamily: 'Prompt', fontSize: Math.round(13 * s), fontWeight: '700',
      charSpacing: 100, fill: '#eef5f2', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (emeraldFrame) canvas.add(emeraldFrame);
    canvas.add(kicker, title, qrPlate, ctaPill, cta);
    positionQr(0, -14, 160);
  }

  // T7. เรือนต้น (Ruean Ton Craft — ผ้าฝ้ายธรรมชาติ + แถบทอบนและเชิงมัดหมี่ครามแยกชิ้น)
  else if (templateId === 'thai-rueanton') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-cotton.jpg',
      W, H, 18 * s, 'rgba(38,70,83,0.2)', '#f4efe2'
    );
    const topStripe = await spawnOrnamentImage(
      '/assets/thai-ornaments/rueanton-top-stripe.webp',
      cx, cy - 205 * s, W, 22 * s, false, false, 10 * s
    );
    const mudmeeBot = await spawnOrnamentImage(
      '/assets/thai-ornaments/mudmee-hem-indigo.webp',
      cx, cy + 141 * s, W, 150 * s, false, false, 14 * s
    );
    const title = new fabric.IText(isThai ? 'เรือนต้น คราฟต์' : 'Ruean Ton Craft', {
      left: cx, top: cy - 156 * s, fontFamily: 'Prompt', fontSize: Math.round(24 * s), fontWeight: '800',
      fill: '#1d3c52', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'เปิดกล้องสแกนเพื่อชมเมนูและเรื่องราว' : 'Scan for our menu & craft story', {
      left: cx, top: cy - 128 * s, fontFamily: 'Sarabun', fontSize: Math.round(11.5 * s), fontWeight: '600',
      fill: '#3c6075', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 18 * s, width: 176 * s, height: 176 * s, rx: 14 * s, ry: 14 * s,
      fill: '#ffffff', stroke: '#1d3c52', strokeWidth: 1.6, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(29,60,82,0.14)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 148 * s, width: 186 * s, height: 34 * s, rx: 17 * s, ry: 17 * s,
      fill: '#faf7f0', stroke: '#1d3c52', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.22)', blur: 12, offsetX: 0, offsetY: 4 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนที่นี่ · SIAM INDIGO' : 'SCAN · SIAM INDIGO', {
      left: cx, top: cy + 148 * s, fontFamily: 'Prompt', fontSize: Math.round(12 * s), fontWeight: '700',
      charSpacing: 60, fill: '#1d3c52', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (topStripe) canvas.add(topStripe);
    if (mudmeeBot) canvas.add(mudmeeBot);
    canvas.add(title, sub, qrPlate, ctaPill, cta);
    positionQr(0, -18, 152);
  }

  // T8. อมรินทร์ (Amarin Silk — ไหมม่วงเม็ดมะปราง + กรอบยกทองดอกพิกุลและมุมกระจัง 1:1 แยกชิ้น)
  else if (templateId === 'thai-amarin') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-plum.jpg',
      W, H, 18 * s, 'rgba(39,16,37,0.44)', '#3e1f3a'
    );
    const goldFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/amarin-frame-gold.webp',
      cx, cy, W, H, false, false, 18 * s
    );
    const kicker = new fabric.IText('ROYAL AMARIN SILK', {
      left: cx, top: cy - 146 * s, fontFamily: 'Inter', fontSize: Math.round(8 * s), fontWeight: '700',
      charSpacing: 220, fill: '#e5c158', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'อมรินทร์ ไหมไทย' : 'AMARIN SILK', {
      left: cx, top: cy - 118 * s, fontFamily: 'Noto Serif Thai', fontSize: Math.round(22 * s), fontWeight: '700',
      charSpacing: 50, fill: '#f5d77f', originX: 'center', originY: 'center',
    });
    const qrBox = new fabric.Rect({
      left: cx, top: cy - 4 * s, width: 180 * s, height: 180 * s, rx: 12 * s, ry: 12 * s,
      fill: '#341631', stroke: '#e5c158', strokeWidth: 1.5, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(229,193,88,0.2)', blur: 18, offsetX: 0, offsetY: 0 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนเพื่อชมคอลเลกชันผ้าไหม' : 'SCAN TO VIEW SILK COLLECTION', {
      left: cx, top: cy + 114 * s, fontFamily: 'Prompt', fontSize: Math.round(11.5 * s), fontWeight: '700',
      charSpacing: 80, fill: '#f5e6c4', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (goldFrame) canvas.add(goldFrame);
    canvas.add(kicker, title, qrBox, cta);
    positionQr(0, -4, 158);
  }

  // T9. มัดหมี่ & ผ้าขิด (Isan Praewa & Khit — พื้นไหมครีม + แถบผ้าไหมแพรวาบน-ล่างแยกชิ้น)
  else if (templateId === 'thai-isan') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-cream.jpg',
      W, H, 16 * s, 'rgba(120,28,28,0.24)', '#f5efe0'
    );
    const bandTop = await spawnOrnamentImage(
      '/assets/thai-ornaments/praewa-band-red.webp',
      cx, cy - 167 * s, W, 98 * s, false, false, 12 * s
    );
    const bandBot = await spawnOrnamentImage(
      '/assets/thai-ornaments/praewa-band-red.webp',
      cx, cy + 167 * s, W, 98 * s, false, false, 12 * s
    );
    const title = new fabric.IText(isThai ? 'มัดหมี่ & ผ้าขิด' : 'ISAN PRAEWA', {
      left: cx, top: cy - 96 * s, fontFamily: 'Kanit', fontSize: Math.round(23 * s), fontWeight: '800',
      charSpacing: 50, fill: '#7f1d1d', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy + 2 * s, width: 164 * s, height: 164 * s, rx: 12 * s, ry: 12 * s,
      fill: '#ffffff', stroke: '#7f1d1d', strokeWidth: 1.8, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(127,29,29,0.16)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนที่นี่ · หัตถศิลป์ถิ่นอีสาน' : 'SCAN HERE · ISAN WEAVE', {
      left: cx, top: cy + 102 * s, fontFamily: 'Prompt', fontSize: Math.round(11.5 * s), fontWeight: '700',
      charSpacing: 70, fill: '#4a1414', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (bandTop) canvas.add(bandTop);
    if (bandBot) canvas.add(bandBot);
    canvas.add(title, qrPlate, cta);
    positionQr(0, 2, 142);
  }

  // T10. สยามป๊อป (Siam Pop — ไหมครีมทอง + กรอบตัดมุมและเชิงยกดอกส้มชาไทย 1:1 แยกชิ้น)
  else if (templateId === 'thai-siampop') {
    const W = 324 * s;
    const H = 432 * s;
    const silkBg = await spawnThaiArtCard(
      '/assets/thai-art/silk-warmgold.jpg',
      W, H, 20 * s, 'rgba(154,68,28,0.22)', '#fbf3df'
    );
    const terraFrame = await spawnOrnamentImage(
      '/assets/thai-ornaments/siampop-frame-terracotta.webp',
      cx, cy, W, H, false, false, 20 * s
    );
    const title = new fabric.IText(isThai ? 'สยามป๊อป คาเฟ่' : 'SIAM POP CAFE', {
      left: cx, top: cy - 154 * s, fontFamily: 'Kanit', fontSize: Math.round(25 * s), fontWeight: '800',
      fill: '#2e4e35', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'ชาไทย · กาแฟ · ขนมไทยร่วมสมัย' : 'Modern Thai Drinks & Crafts', {
      left: cx, top: cy - 126 * s, fontFamily: 'Prompt', fontSize: Math.round(11 * s), fontWeight: '600',
      fill: '#b45324', originX: 'center', originY: 'center',
    });
    const qrPlate = new fabric.Rect({
      left: cx, top: cy - 14 * s, width: 184 * s, height: 184 * s, rx: 16 * s, ry: 16 * s,
      fill: '#ffffff', stroke: '#b45324', strokeWidth: 1.6, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(180,83,36,0.16)', blur: 16, offsetX: 0, offsetY: 6 }),
    });
    const ctaPill = new fabric.Rect({
      left: cx, top: cy + 102 * s, width: 196 * s, height: 34 * s, rx: 17 * s, ry: 17 * s,
      fill: '#b45324', originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(180,83,36,0.28)', blur: 12, offsetX: 0, offsetY: 4 }),
    });
    const cta = new fabric.IText(isThai ? 'สแกนจ่ายที่นี่' : 'SCAN TO PAY HERE', {
      left: cx, top: cy + 102 * s, fontFamily: 'Prompt', fontSize: Math.round(13.5 * s), fontWeight: '800',
      fill: '#ffffff', originX: 'center', originY: 'center',
    });
    canvas.add(silkBg);
    if (terraFrame) canvas.add(terraFrame);
    canvas.add(title, sub, qrPlate, ctaPill, cta);
    positionQr(0, -14, 160);
  }

  if (liveQr) canvas.bringObjectToFront(liveQr);
  if (typeof (canvas as fabric.Canvas).discardActiveObject === 'function') {
    (canvas as fabric.Canvas).discardActiveObject();
  }
  canvas.requestRenderAll();
}

/**
 * Builds a matching QrStyleConfig preview for the Generator page when the user selects
 * one of the 16 Modular Canvas Templates directly from the Generator's Template Gallery.
 */
export function buildStyleFromModularTemplate(
  id: Exclude<ModularTemplateId, 'qr-only'>,
  isThai: boolean
): { style: QrStyleConfig; suggestedType: QrContentType } {
  const item = MODULAR_TEMPLATE_CATALOG.find((x) => x.id === id);
  const accent = item?.accent ?? '#f97316';

  const CHADA_GOLD_LOGO_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#141414"/><path d="M32 7 L37 23 L43 27 L40 36 L47 40 L45 47 H19 L17 40 L24 36 L21 27 L27 23 Z" fill="#F3D06B"/><path d="M16 47 H48 L51 54 H13 Z" fill="none" stroke="#E5C158" stroke-width="2.6" stroke-linejoin="round"/></svg>'
  )}`;

  const presets: Record<
    Exclude<ModularTemplateId, 'qr-only'>,
    {
      suggestedType: QrContentType;
      frameTextEn: string;
      frameTextTh: string;
      frameSubtitleEn: string;
      frameSubtitleTh: string;
      qrOverrides?: Partial<QrStyleConfig>;
    }
  > = {
    'minimal-card': {
      suggestedType: 'url',
      frameTextEn: 'SCAN ME',
      frameTextTh: 'สแกนที่นี่',
      frameSubtitleEn: 'Point your phone camera',
      frameSubtitleTh: 'เปิดกล้องมือถือเพื่อสแกน',
    },
    'cafe-wifi': {
      suggestedType: 'wifi',
      frameTextEn: 'FREE WI-FI',
      frameTextTh: 'ฟรี WI-FI คาเฟ่',
      frameSubtitleEn: 'Scan to connect',
      frameSubtitleTh: 'สแกนเชื่อมต่อทันที',
    },
    'restaurant-menu': {
      suggestedType: 'url',
      frameTextEn: 'DIGITAL MENU',
      frameTextTh: 'สแกนดูเมนูอาหาร',
      frameSubtitleEn: 'Scan to order at table',
      frameSubtitleTh: 'เปิดกล้องดูเมนูและสั่งอาหาร',
    },
    'coffee-craft': {
      suggestedType: 'url',
      frameTextEn: 'CRAFT COFFEE',
      frameTextTh: 'เมนูกาแฟพิเศษ',
      frameSubtitleEn: 'Fresh roasted daily',
      frameSubtitleTh: 'คั่วสดใหม่ทุกวัน',
    },
    'hotel-wifi': {
      suggestedType: 'wifi',
      frameTextEn: 'GUEST WI-FI',
      frameTextTh: 'WI-FI สำหรับผู้เข้าพัก',
      frameSubtitleEn: 'High-speed room internet',
      frameSubtitleTh: 'อินเทอร์เน็ตความเร็วสูง',
    },
    'payment-standee': {
      suggestedType: 'promptpay',
      frameTextEn: 'SCAN TO PAY',
      frameTextTh: 'สแกนเพื่อชำระเงิน',
      frameSubtitleEn: 'PromptPay accepted',
      frameSubtitleTh: 'รองรับพร้อมเพย์ทุกธนาคาร',
    },
    'promptpay-gold': {
      suggestedType: 'promptpay',
      frameTextEn: 'PROMPTPAY',
      frameTextTh: 'พร้อมเพย์ร้านค้า',
      frameSubtitleEn: 'Fast & secure transfer',
      frameSubtitleTh: 'โอนไว ปลอดภัย ไม่มีค่าธรรมเนียม',
    },
    'tip-jar': {
      suggestedType: 'promptpay',
      frameTextEn: 'LEAVE A TIP',
      frameTextTh: 'สนับสนุนทีมงาน',
      frameSubtitleEn: 'Thank you for your kindness',
      frameSubtitleTh: 'ขอบคุณสำหรับกำลังใจครับ',
    },
    'delivery-order': {
      suggestedType: 'url',
      frameTextEn: 'ORDER DELIVERY',
      frameTextTh: 'สั่งเดลิเวอรี',
      frameSubtitleEn: 'Fast delivery to your door',
      frameSubtitleTh: 'ส่งตรงถึงบ้านทุกวัน',
    },
    'social-promo': {
      suggestedType: 'url',
      frameTextEn: 'FOLLOW US!',
      frameTextTh: 'ติดตามเราเลย!',
      frameSubtitleEn: 'Updates & special offers',
      frameSubtitleTh: 'อัปเดตโปรโมชันใหม่ทุกวัน',
    },
    'line-oa': {
      suggestedType: 'url',
      frameTextEn: 'ADD LINE OA',
      frameTextTh: 'แอดไลน์ร้านเรา',
      frameSubtitleEn: 'Get exclusive coupons',
      frameSubtitleTh: 'รับคูปองส่วนลดพิเศษ',
    },
    'ig-follow': {
      suggestedType: 'url',
      frameTextEn: 'FOLLOW ON IG',
      frameTextTh: 'ติดตาม Instagram',
      frameSubtitleEn: 'Tag us in your story!',
      frameSubtitleTh: 'แท็กสตอรี่รับส่วนลดพิเศษ',
    },
    'google-review': {
      suggestedType: 'url',
      frameTextEn: 'RATE US 5 STARS',
      frameTextTh: 'รีวิวให้เรา 5 ดาว',
      frameSubtitleEn: 'We love your feedback',
      frameSubtitleTh: 'ขอบคุณทุกกำลังใจจากลูกค้า',
    },
    'flash-sale': {
      suggestedType: 'url',
      frameTextEn: 'FLASH SALE 20%',
      frameTextTh: 'ลดพิเศษ 20%!',
      frameSubtitleEn: 'Scan to claim coupon',
      frameSubtitleTh: 'สแกนรับคูปองส่วนลดทันที',
    },
    'business-card': {
      suggestedType: 'vcard',
      frameTextEn: 'SAVE CONTACT',
      frameTextTh: 'บันทึกนามบัตร',
      frameSubtitleEn: 'Scan to add phone & email',
      frameSubtitleTh: 'สแกนเก็บเบอร์และอีเมลทันที',
    },
    'event-pass': {
      suggestedType: 'url',
      frameTextEn: 'VIP EVENT PASS',
      frameTextTh: 'บัตรเข้างาน VIP',
      frameSubtitleEn: 'Show at check-in desk',
      frameSubtitleTh: 'แสดงคิวอาร์โค้ดที่จุดลงทะเบียน',
    },
    'editorial-pay': {
      suggestedType: 'promptpay',
      frameTextEn: 'Scan here for payment',
      frameTextTh: 'สแกนที่นี่เพื่อชำระเงิน',
      frameSubtitleEn: 'Verify amount before paying',
      frameSubtitleTh: 'กรุณาตรวจสอบยอดเงินก่อนโอน',
    },
    'mono-grid-menu': {
      suggestedType: 'url',
      frameTextEn: 'SCAN ME',
      frameTextTh: 'สแกนเลย',
      frameSubtitleEn: 'View our digital menu',
      frameSubtitleTh: 'เปิดดูเมนูอาหารของเรา',
    },
    'olive-checkout': {
      suggestedType: 'promptpay',
      frameTextEn: 'SCAN HERE',
      frameTextTh: 'สแกนที่นี่',
      frameSubtitleEn: 'Fast contactless checkout',
      frameSubtitleTh: 'ชำระเงินรวดเร็วไร้สัมผัส',
    },
    'berry-sweet-pay': {
      suggestedType: 'promptpay',
      frameTextEn: 'SCAN QR CODE',
      frameTextTh: 'สแกนคิวอาร์โค้ด',
      frameSubtitleEn: 'Thank you so much!',
      frameSubtitleTh: 'ขอบคุณที่อุดหนุนค่ะ',
    },
    'retro-blob-order': {
      suggestedType: 'url',
      frameTextEn: 'SCAN HERE',
      frameTextTh: 'สแกนที่นี่เลย',
      frameSubtitleEn: 'Order & Payment',
      frameSubtitleTh: 'สั่งอาหารและชำระเงิน',
    },
    'rose-arch-pay': {
      suggestedType: 'promptpay',
      frameTextEn: 'SCAN HERE',
      frameTextTh: 'สแกนชำระเงิน',
      frameSubtitleEn: 'Verify amount before paying',
      frameSubtitleTh: 'ตรวจสอบยอดก่อนชำระ',
    },
    'civic-megaphone': {
      suggestedType: 'url',
      frameTextEn: 'JOIN THE EVENT',
      frameTextTh: 'ร่วมกิจกรรมเลย',
      frameSubtitleEn: 'Scan to get started',
      frameSubtitleTh: 'สแกนเพื่อเริ่มต้นใช้งาน',
    },
    'pop-sticker-scan': {
      suggestedType: 'url',
      frameTextEn: 'SCAN NOW!',
      frameTextTh: 'สแกนเลย!',
      frameSubtitleEn: 'Quick link sticker',
      frameSubtitleTh: 'สติกเกอร์สแกนลิงก์ไว',
    },
    'amber-square-frame': {
      suggestedType: 'url',
      frameTextEn: 'SCAN HERE',
      frameTextTh: 'สแกนที่นี่',
      frameSubtitleEn: '4-sided square sticker',
      frameSubtitleTh: 'สติกเกอร์สี่เหลี่ยมกรอบสแกน',
    },
    'split-brand-card': {
      suggestedType: 'vcard',
      frameTextEn: 'YOUR BRAND',
      frameTextTh: 'แบรนด์ของคุณ',
      frameSubtitleEn: 'Scan for details',
      frameSubtitleTh: 'สแกนดูรายละเอียด',
    },
    'pastel-bank-pay': {
      suggestedType: 'promptpay',
      frameTextEn: 'SCAN TO PAY',
      frameTextTh: 'สแกนเพื่อชำระเงิน',
      frameSubtitleEn: 'Bank transfer details',
      frameSubtitleTh: 'ช่องทางการโอนเงิน',
    },
    'emerald-survey': {
      suggestedType: 'url',
      frameTextEn: 'CUSTOMER SURVEY',
      frameTextTh: 'แบบประเมินความพึงพอใจ',
      frameSubtitleEn: 'Thank you for your feedback',
      frameSubtitleTh: 'ขอบคุณที่ร่วมแสดงความคิดเห็น',
    },
    'sunshine-feedback': {
      suggestedType: 'url',
      frameTextEn: 'RATE YOUR EXPERIENCE',
      frameTextTh: 'แบบประเมินความพึงพอใจ',
      frameSubtitleEn: 'Your voice matters',
      frameSubtitleTh: 'ความคิดเห็นของคุณมีค่า',
    },
    'ribbon-vip-promo': {
      suggestedType: 'url',
      frameTextEn: 'SPECIAL OFFER',
      frameTextTh: 'สิทธิพิเศษสมาชิก',
      frameSubtitleEn: 'Scan for reward',
      frameSubtitleTh: 'สแกนรับคูปองส่วนลด',
    },
    'thai-chakkraphat': {
      suggestedType: 'url',
      frameTextEn: 'CHAKKRAPHAT',
      frameTextTh: 'ชุดไทยจักรพรรดิ',
      frameSubtitleEn: 'Scan to open link',
      frameSubtitleTh: 'สแกนเพื่อเปิดลิงก์',
      qrOverrides: {
        colorMode: 'gradient',
        gradientStart: '#F3D06B',
        gradientEnd: '#C5A059',
        gradientAngle: 135,
        foregroundColor: '#E5C158',
        backgroundColor: '#141414',
        dotType: 'classy',
        cornerSquareType: 'extra-rounded',
        cornerDotType: 'dot',
        logoPreset: 'custom',
        logoDataUrl: CHADA_GOLD_LOGO_DATA_URL,
      },
    },
    'thai-chakri': {
      suggestedType: 'url',
      frameTextEn: 'CHAKRI ELEGANCE',
      frameTextTh: 'ชุดไทยจักรี',
      frameSubtitleEn: 'Scan to explore',
      frameSubtitleTh: 'สแกนเพื่อเข้าชมรายละเอียด',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#3B2818',
        backgroundColor: '#FFFFFF',
        dotType: 'classy-rounded',
      },
    },
    'thai-siwalai': {
      suggestedType: 'url',
      frameTextEn: 'SIWALAI ROYAL',
      frameTextTh: 'ชุดไทยศิวาลัย',
      frameSubtitleEn: 'Scan QR code here',
      frameSubtitleTh: 'สแกนคิวอาร์โค้ดที่นี่',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#F2D272',
        backgroundColor: '#7A1C1C',
        dotType: 'classy',
      },
    },
    'thai-boromphiman': {
      suggestedType: 'url',
      frameTextEn: 'BOROMPHIMAN',
      frameTextTh: 'ชุดไทยบรมพิมาน',
      frameSubtitleEn: 'Scan to connect',
      frameSubtitleTh: 'สแกนเพื่อเชื่อมต่อ',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#DFC78C',
        backgroundColor: '#1B2A4A',
        dotType: 'rounded',
      },
    },
    'thai-dusit': {
      suggestedType: 'url',
      frameTextEn: 'DUSIT MODERN',
      frameTextTh: 'ชุดไทยดุสิต',
      frameSubtitleEn: 'Scan with camera',
      frameSubtitleTh: 'สแกนที่นี่ด้วยกล้องมือถือ',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#A65D6A',
        backgroundColor: '#FFFFFF',
        dotType: 'classy',
      },
    },
    'thai-chitralada': {
      suggestedType: 'url',
      frameTextEn: 'CHITRALADA',
      frameTextTh: 'ชุดไทยจิตรลดา',
      frameSubtitleEn: 'Scan now',
      frameSubtitleTh: 'สแกนเลย',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#24423A',
        backgroundColor: '#FFFFFF',
        dotType: 'rounded',
      },
    },
    'thai-rueanton': {
      suggestedType: 'url',
      frameTextEn: 'RUEAN TON CRAFT',
      frameTextTh: 'เรือนต้น คราฟต์',
      frameSubtitleEn: 'Scan for menu',
      frameSubtitleTh: 'สแกนเพื่อชมเมนู',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#264653',
        backgroundColor: '#FFFFFF',
        dotType: 'rounded',
      },
    },
    'thai-amarin': {
      suggestedType: 'url',
      frameTextEn: 'AMARIN SILK',
      frameTextTh: 'อมรินทร์ ไหมไทย',
      frameSubtitleEn: 'Thai Heritage collection',
      frameSubtitleTh: 'คอลเลกชันผ้าไหมไทย',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#D4AF37',
        backgroundColor: '#3E1F3A',
        dotType: 'classy',
      },
    },
    'thai-isan': {
      suggestedType: 'url',
      frameTextEn: 'ISAN GRAPHIC',
      frameTextTh: 'มัดหมี่ & ผ้าขิด',
      frameSubtitleEn: 'Isan weave craft',
      frameSubtitleTh: 'หัตถศิลป์ถิ่นอีสาน',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#1E1E1E',
        backgroundColor: '#FFFFFF',
        dotType: 'square',
      },
    },
    'thai-siampop': {
      suggestedType: 'promptpay',
      frameTextEn: 'SIAM POP CAFE',
      frameTextTh: 'สยามป๊อป คาเฟ่',
      frameSubtitleEn: 'Scan to pay here',
      frameSubtitleTh: 'สแกนจ่ายที่นี่',
      qrOverrides: {
        colorMode: 'solid',
        foregroundColor: '#3A5A40',
        backgroundColor: '#FFFFFF',
        dotType: 'extra-rounded',
      },
    },
  };

  const p = presets[id];
  return {
    suggestedType: p.suggestedType,
    style: {
      ...INITIAL_STYLE_CONFIG,
      foregroundColor: item?.dark ? '#18181b' : accent,
      frameStyle: 'card',
      frameColor: accent,
      frameTextColor: accent,
      frameText: isThai ? p.frameTextTh : p.frameTextEn,
      frameSubtitle: isThai ? p.frameSubtitleTh : p.frameSubtitleEn,
      ...(p.qrOverrides ?? {}),
    },
  };
}

/**
 * Spawns ANY of the 32 original Generator QR Templates as 100% separate, unlocked,
 * piece-by-piece editable Fabric.js objects on the Canvas — faithfully matching its
 * exact `frameStyle` (double, card, polaroid, ticket, banner-bottom, banner-top, badge-top, minimal)!
 */
export async function applyGeneratorTemplateAsModular(
  canvas: fabric.Canvas,
  tpl: QrTemplateDefinition,
  isThai: boolean
): Promise<void> {
  const cx = canvas.getWidth() / 2;
  const cy = canvas.getHeight() / 2;
  const s = Math.min(
    1,
    (canvas.getWidth() - 32) / 360,
    (canvas.getHeight() - 32) / 460
  );

  const objects = canvas.getObjects() as WorkspaceFabricObject[];
  let liveQr: WorkspaceFabricObject | null = null;
  for (const obj of objects) {
    if (obj.qrObjectId === LIVE_QR_OBJECT_ID) {
      liveQr = obj;
    } else {
      canvas.remove(obj);
    }
  }

  const fs = tpl.style.frameStyle ?? 'card';
  const frameColor =
    tpl.style.frameColor ?? tpl.style.foregroundColor ?? '#18181b';
  const textColor =
    tpl.style.frameTextColor ??
    (fs === 'bottom' || fs === 'top' || fs === 'badge-top' || fs === 'phone'
      ? '#ffffff'
      : frameColor);
  const cardTitleColor = /^#fff(fff)?$/i.test(textColor.trim())
    ? frameColor
    : textColor;
  const cardBg = '#ffffff';
  const titleText = isThai ? tpl.frameTextTh : tpl.frameTextEn;
  const subText = isThai ? tpl.frameSubtitleTh : tpl.frameSubtitleEn;

  const positionQr = (offsetY: number, sizePx: number) => {
    if (!liveQr) return;
    const targetVisual = sizePx * s;
    const scale = targetVisual / (liveQr.width || 1024);
    liveQr.set({
      left: cx,
      top: cy + offsetY * s,
      scaleX: scale,
      scaleY: scale,
      angle: 0,
      originX: 'center',
      originY: 'center',
    });
    liveQr.setCoords();
  };

  const cardW = 310 * s;
  const cardH = 390 * s;

  if (fs === 'double') {
    const outerCard = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: 22 * s,
      ry: 22 * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: 4,
      originX: 'center',
      originY: 'center',
    });
    const innerBorder = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW - 14 * s,
      height: cardH - 14 * s,
      rx: 16 * s,
      ry: 16 * s,
      fill: 'transparent',
      stroke: frameColor,
      strokeWidth: 1.5,
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy + 126 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(18 * s),
      fontWeight: '700',
      fill: cardTitleColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy + 154 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '500',
      fill: '#52525b',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(outerCard, innerBorder, title, sub);
    positionQr(-34, 212);
  } else if (fs === 'ticket') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: 22 * s,
      ry: 22 * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: 2.5,
      strokeDashArray: [8, 6],
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy + 126 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(18 * s),
      fontWeight: '700',
      fill: cardTitleColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy + 154 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fill: '#52525b',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, title, sub);
    positionQr(-34, 212);
  } else if (fs === 'bottom' || fs === 'phone') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: (fs === 'phone' ? 32 : 24) * s,
      ry: (fs === 'phone' ? 32 : 24) * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: fs === 'phone' ? 5 : 3,
      originX: 'center',
      originY: 'center',
    });
    const bannerH = 82 * s;
    const banner = new fabric.Rect({
      left: cx,
      top: cy + cardH / 2 - bannerH / 2 - 4 * s,
      width: cardW - 12 * s,
      height: bannerH,
      rx: 18 * s,
      ry: 18 * s,
      fill: frameColor,
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy + cardH / 2 - bannerH / 2 - 14 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(17 * s),
      fontWeight: '700',
      fill: textColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy + cardH / 2 - bannerH / 2 + 12 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(12 * s),
      fill: textColor,
      opacity: 0.9,
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, banner, title, sub);
    positionQr(-38, 210);
  } else if (fs === 'top') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: 24 * s,
      ry: 24 * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: 3,
      originX: 'center',
      originY: 'center',
    });
    const bannerH = 76 * s;
    const banner = new fabric.Rect({
      left: cx,
      top: cy - cardH / 2 + bannerH / 2 + 4 * s,
      width: cardW - 12 * s,
      height: bannerH,
      rx: 18 * s,
      ry: 18 * s,
      fill: frameColor,
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy - cardH / 2 + bannerH / 2 - 6 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(17 * s),
      fontWeight: '700',
      fill: textColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy - cardH / 2 + bannerH / 2 + 18 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(12 * s),
      fill: textColor,
      opacity: 0.9,
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, banner, title, sub);
    positionQr(34, 210);
  } else if (fs === 'badge-top') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: 24 * s,
      ry: 24 * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: 4,
      originX: 'center',
      originY: 'center',
    });
    const pill = new fabric.Rect({
      left: cx,
      top: cy - 148 * s,
      width: 214 * s,
      height: 38 * s,
      rx: 19 * s,
      ry: 19 * s,
      fill: frameColor,
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy - 148 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(15 * s),
      fontWeight: '700',
      fill: textColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy + 150 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '600',
      fill: '#52525b',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, pill, title, sub);
    positionQr(2, 206);
  } else {
    // 'card', 'polaroid', 'minimal', etc. — clean card with bottom title & subtitle
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: cardW,
      height: cardH,
      rx: (fs === 'polaroid' ? 16 : 24) * s,
      ry: (fs === 'polaroid' ? 16 : 24) * s,
      fill: cardBg,
      stroke: frameColor,
      strokeWidth: 2.5,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({
        color: 'rgba(0,0,0,0.08)',
        blur: 20,
        offsetX: 0,
        offsetY: 8,
      }),
    });
    const topStrip = new fabric.Rect({
      left: cx,
      top: cy - cardH / 2 + 7 * s,
      width: cardW - 6 * s,
      height: 12 * s,
      rx: 6 * s,
      ry: 6 * s,
      fill: frameColor,
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(titleText, {
      left: cx,
      top: cy + 126 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(18 * s),
      fontWeight: '700',
      fill: cardTitleColor,
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(subText, {
      left: cx,
      top: cy + 154 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fill: '#52525b',
      originX: 'center',
      originY: 'center',
    });
    if (fs === 'polaroid') {
      canvas.add(card, topStrip, title, sub);
    } else {
      canvas.add(card, title, sub);
    }
    positionQr(-34, 212);
  }

  if (liveQr) canvas.bringObjectToFront(liveQr);
  if (typeof (canvas as fabric.Canvas).discardActiveObject === 'function') {
    (canvas as fabric.Canvas).discardActiveObject();
  }
  canvas.requestRenderAll();
}
