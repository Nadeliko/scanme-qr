'use client';

import * as fabric from 'fabric';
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
  category: Exclude<ModularTemplateCategory, 'all'>;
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

  if (templateId === 'qr-only') {
    positionQr(0, 0, 230);
    if (liveQr) canvas.bringObjectToFront(liveQr);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    return;
  }

  // 1. Minimalist Card
  if (templateId === 'minimal-card') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 310 * s,
      height: 400 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#ffffff',
      stroke: '#fed7aa',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(249,115,22,0.12)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const accentBar = new fabric.Rect({
      left: cx,
      top: cy - 178 * s,
      width: 72 * s,
      height: 6 * s,
      rx: 3 * s,
      ry: 3 * s,
      fill: '#f97316',
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สแกนที่นี่' : 'SCAN HERE', {
      left: cx,
      top: cy + 122 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(24 * s),
      fontWeight: '700',
      fill: '#18181b',
      textAlign: 'center',
      originX: 'center',
      originY: 'center',
    });
    const subtitle = new fabric.IText(
      isThai ? 'ดับเบิลคลิกเพื่อแก้ไขข้อความ' : 'Double-click to edit text',
      {
        left: cx,
        top: cy + 156 * s,
        fontFamily: 'Sarabun',
        fontSize: Math.round(14 * s),
        fontWeight: '600',
        fill: '#71717a',
        textAlign: 'center',
        originX: 'center',
        originY: 'center',
      }
    );
    canvas.add(card, accentBar, title, subtitle);
    positionQr(0, -24, 210);
  }

  // 2. Cafe Wi-Fi
  else if (templateId === 'cafe-wifi') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 320 * s,
      height: 430 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#ffffff',
      stroke: '#fdba74',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(154,52,18,0.10)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const pill = new fabric.Rect({
      left: cx,
      top: cy - 168 * s,
      width: 170 * s,
      height: 36 * s,
      rx: 18 * s,
      ry: 18 * s,
      fill: '#fff7ed',
      stroke: '#fed7aa',
      strokeWidth: 1.5,
      originX: 'center',
      originY: 'center',
    });
    const headerText = new fabric.IText('FREE WI-FI', {
      left: cx + 14 * s,
      top: cy - 168 * s,
      fontFamily: 'Kanit',
      fontSize: Math.round(16 * s),
      fontWeight: '700',
      fill: '#ea580c',
      originX: 'center',
      originY: 'center',
    });
    const wifiIcon = await spawnSvgSticker('wifi', '#f97316');
    if (wifiIcon) {
      wifiIcon.set({ left: cx - 54 * s, top: cy - 168 * s, scaleX: 0.36 * s, scaleY: 0.36 * s });
    }
    const netName = new fabric.IText(
      isThai ? 'ชื่อ Wi-Fi: MyCafe_5G' : 'Network: MyCafe_5G',
      {
        left: cx,
        top: cy + 122 * s,
        fontFamily: 'Prompt',
        fontSize: Math.round(16 * s),
        fontWeight: '700',
        fill: '#18181b',
        textAlign: 'center',
        originX: 'center',
        originY: 'center',
      }
    );
    const passText = new fabric.IText(
      isThai ? 'รหัสผ่าน: coffee2026' : 'Pass: coffee2026',
      {
        left: cx,
        top: cy + 154 * s,
        fontFamily: 'Sarabun',
        fontSize: Math.round(14 * s),
        fontWeight: '600',
        fill: '#71717a',
        textAlign: 'center',
        originX: 'center',
        originY: 'center',
      }
    );
    canvas.add(card, pill, headerText, netName, passText);
    if (wifiIcon) canvas.add(wifiIcon);
    positionQr(0, -22, 200);
  }

  // 3. Restaurant Digital Menu
  else if (templateId === 'restaurant-menu') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 324 * s,
      height: 436 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#fffbeb',
      stroke: '#d97706',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(180,83,9,0.12)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const headerBar = new fabric.Rect({
      left: cx,
      top: cy - 172 * s,
      width: 240 * s,
      height: 40 * s,
      rx: 20 * s,
      ry: 20 * s,
      fill: '#9a3412',
      originX: 'center',
      originY: 'center',
    });
    const menuTitle = new fabric.IText(isThai ? 'สแกนดูเมนูอาหาร' : 'SCAN FOR MENU', {
      left: cx + 14 * s,
      top: cy - 172 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(15 * s),
      fontWeight: '700',
      fill: '#ffffff',
      originX: 'center',
      originY: 'center',
    });
    const icon = await spawnSvgSticker('utensils', '#fde68a');
    if (icon) {
      icon.set({ left: cx - 82 * s, top: cy - 172 * s, scaleX: 0.36 * s, scaleY: 0.36 * s });
    }
    const shop = new fabric.IText(isThai ? 'ครัวคุณแม่ · โต๊ะ 01' : 'BISTRO HOUSE · TABLE 01', {
      left: cx,
      top: cy + 124 * s,
      fontFamily: 'Kanit',
      fontSize: Math.round(18 * s),
      fontWeight: '700',
      fill: '#78350f',
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สั่งอาหารและเครื่องดื่มได้ทันที' : 'Order food & drinks from your phone', {
      left: cx,
      top: cy + 158 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '600',
      fill: '#92400e',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, headerBar, menuTitle, shop, sub);
    if (icon) canvas.add(icon);
    positionQr(0, -22, 200);
  }

  // 4. Payment Standee
  else if (templateId === 'payment-standee') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 320 * s,
      height: 440 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#ffffff',
      stroke: '#f97316',
      strokeWidth: 2.5,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(249,115,22,0.14)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const badgeBg = new fabric.Rect({
      left: cx,
      top: cy - 174 * s,
      width: 224 * s,
      height: 40 * s,
      rx: 20 * s,
      ry: 20 * s,
      fill: '#f97316',
      originX: 'center',
      originY: 'center',
    });
    const badgeText = new fabric.IText(isThai ? 'สแกนเพื่อชำระเงิน' : 'SCAN TO PAY', {
      left: cx,
      top: cy - 174 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(16 * s),
      fontWeight: '700',
      fill: '#ffffff',
      originX: 'center',
      originY: 'center',
    });
    const shopName = new fabric.IText(isThai ? 'ชื่อร้านค้าของคุณ' : 'Your Shop Name', {
      left: cx,
      top: cy + 126 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(19 * s),
      fontWeight: '700',
      fill: '#18181b',
      originX: 'center',
      originY: 'center',
    });
    const promptPayLabel = new fabric.IText(
      isThai ? 'รองรับ PromptPay ทุกธนาคาร' : 'PromptPay & Mobile Banking',
      {
        left: cx,
        top: cy + 158 * s,
        fontFamily: 'Sarabun',
        fontSize: Math.round(13 * s),
        fontWeight: '600',
        fill: '#ea580c',
        originX: 'center',
        originY: 'center',
      }
    );
    canvas.add(card, badgeBg, badgeText, shopName, promptPayLabel);
    positionQr(0, -22, 200);
  }

  // 5. Tip Jar / Buy Me a Coffee
  else if (templateId === 'tip-jar') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 316 * s,
      height: 424 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#fff5f5',
      stroke: '#fecaca',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(239,68,68,0.10)', blur: 22, offsetX: 0, offsetY: 10 }),
    });
    const heart = await spawnSvgSticker('heart', '#ef4444');
    if (heart) {
      heart.set({ left: cx, top: cy - 168 * s, scaleX: 0.56 * s, scaleY: 0.56 * s });
    }
    const title = new fabric.IText(isThai ? 'สนับสนุน / ให้ทิป' : 'BUY ME A COFFEE', {
      left: cx,
      top: cy + 122 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(20 * s),
      fontWeight: '700',
      fill: '#991b1b',
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'ขอบคุณทุกกำลังใจครับ ♥' : 'Thank you for your support ♥', {
      left: cx,
      top: cy + 156 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(14 * s),
      fontWeight: '600',
      fill: '#dc2626',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, title, sub);
    if (heart) canvas.add(heart);
    positionQr(0, -18, 202);
  }

  // 6. Social / Menu Promo (Freeform — no backing card)
  else if (templateId === 'social-promo') {
    const headline = new fabric.IText(
      isThai ? 'ติดตามโปรลับ\nกดสแกนเลย!' : 'EXCLUSIVE\nSCAN NOW!',
      {
        left: cx,
        top: cy - 156 * s,
        fontFamily: 'Kanit',
        fontSize: Math.round(28 * s),
        fontWeight: '700',
        fill: '#18181b',
        textAlign: 'center',
        lineHeight: 1.15,
        originX: 'center',
        originY: 'center',
      }
    );
    const arrow = await spawnSvgSticker('arrow', '#f97316');
    if (arrow) {
      arrow.set({ left: cx - 125 * s, top: cy - 72 * s, scaleX: 0.72 * s, scaleY: 0.72 * s, angle: 30 });
    }
    const sparkle = await spawnSvgSticker('sparkle', '#f97316');
    if (sparkle) {
      sparkle.set({ left: cx + 126 * s, top: cy - 154 * s, scaleX: 0.55 * s, scaleY: 0.55 * s });
    }
    const ctaPill = new fabric.Rect({
      left: cx,
      top: cy + 146 * s,
      width: 210 * s,
      height: 44 * s,
      rx: 22 * s,
      ry: 22 * s,
      fill: '#f97316',
      originX: 'center',
      originY: 'center',
    });
    const ctaText = new fabric.IText('@YOURBRAND', {
      left: cx,
      top: cy + 146 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(16 * s),
      fontWeight: '700',
      fill: '#ffffff',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(headline, ctaPill, ctaText);
    if (arrow) canvas.add(arrow);
    if (sparkle) canvas.add(sparkle);
    positionQr(0, -4, 212);
  }

  // 7. 5-Star Google Review
  else if (templateId === 'google-review') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 320 * s,
      height: 430 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#ffffff',
      stroke: '#fde68a',
      strokeWidth: 2.5,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(245,158,11,0.14)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const stars = new fabric.IText('★ ★ ★ ★ ★', {
      left: cx,
      top: cy - 168 * s,
      fontFamily: 'Inter',
      fontSize: Math.round(24 * s),
      fontWeight: '700',
      fill: '#f59e0b',
      originX: 'center',
      originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'ชอบร้านเรา รีวิว 5 ดาวเลย!' : 'LOVE US? LEAVE A REVIEW!', {
      left: cx,
      top: cy + 124 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(17 * s),
      fontWeight: '700',
      fill: '#18181b',
      originX: 'center',
      originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนเพื่อรับส่วนลดครั้งถัดไป' : 'Scan to share your experience', {
      left: cx,
      top: cy + 156 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '600',
      fill: '#71717a',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, stars, title, sub);
    positionQr(0, -20, 204);
  }

  // 8. Flash Sale Promo
  else if (templateId === 'flash-sale') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 320 * s,
      height: 436 * s,
      rx: 28 * s,
      ry: 28 * s,
      fill: '#ffedd5',
      stroke: '#f97316',
      strokeWidth: 3,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(234,88,12,0.18)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const topBanner = new fabric.Rect({
      left: cx,
      top: cy - 170 * s,
      width: 250 * s,
      height: 44 * s,
      rx: 14 * s,
      ry: 14 * s,
      fill: '#ea580c',
      originX: 'center',
      originY: 'center',
    });
    const saleText = new fabric.IText(isThai ? 'ลดทันที 20%!' : '20% OFF TODAY!', {
      left: cx,
      top: cy - 170 * s,
      fontFamily: 'Kanit',
      fontSize: Math.round(22 * s),
      fontWeight: '700',
      fill: '#ffffff',
      originX: 'center',
      originY: 'center',
    });
    const cta = new fabric.IText(isThai ? 'สแกนรับคูปองเลยตอนนี้' : 'SCAN TO CLAIM COUPON', {
      left: cx,
      top: cy + 142 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(16 * s),
      fontWeight: '700',
      fill: '#9a3412',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, topBanner, saleText, cta);
    positionQr(0, -14, 206);
  }

  // 9. Sleek Dark Business Card (Horizontal)
  else if (templateId === 'business-card') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 390 * s,
      height: 230 * s,
      rx: 24 * s,
      ry: 24 * s,
      fill: '#18181b',
      stroke: '#f97316',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.22)', blur: 26, offsetX: 0, offsetY: 12 }),
    });
    const accent = new fabric.Rect({
      left: cx - 170 * s,
      top: cy,
      width: 6 * s,
      height: 140 * s,
      rx: 3 * s,
      ry: 3 * s,
      fill: '#f97316',
      originX: 'center',
      originY: 'center',
    });
    const name = new fabric.IText(isThai ? 'สมชาย ใจดี' : 'ALEX MORGAN', {
      left: cx - 80 * s,
      top: cy - 42 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(20 * s),
      fontWeight: '700',
      fill: '#ffffff',
      originX: 'center',
      originY: 'center',
    });
    const role = new fabric.IText(isThai ? 'Founder · QReating' : 'Founder · QReating', {
      left: cx - 80 * s,
      top: cy - 10 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '600',
      fill: '#fb923c',
      originX: 'center',
      originY: 'center',
    });
    const contact = new fabric.IText('081-234-5678\nhello@qreating.app', {
      left: cx - 80 * s,
      top: cy + 40 * s,
      fontFamily: 'Inter',
      fontSize: Math.round(12 * s),
      fill: '#a1a1aa',
      textAlign: 'center',
      lineHeight: 1.4,
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, accent, name, role, contact);
    positionQr(104, 0, 152);
  }

  // 10. Event VIP Pass / Ticket
  else if (templateId === 'event-pass') {
    const card = new fabric.Rect({
      left: cx,
      top: cy,
      width: 316 * s,
      height: 440 * s,
      rx: 26 * s,
      ry: 26 * s,
      fill: '#ffffff',
      stroke: '#f97316',
      strokeWidth: 2,
      strokeDashArray: [8, 6],
      originX: 'center',
      originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(249,115,22,0.12)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const vipPill = new fabric.Rect({
      left: cx,
      top: cy - 174 * s,
      width: 148 * s,
      height: 36 * s,
      rx: 18 * s,
      ry: 18 * s,
      fill: '#18181b',
      originX: 'center',
      originY: 'center',
    });
    const vipText = new fabric.IText('VIP PASS', {
      left: cx + 12 * s,
      top: cy - 174 * s,
      fontFamily: 'Kanit',
      fontSize: Math.round(15 * s),
      fontWeight: '700',
      fill: '#fbbf24',
      originX: 'center',
      originY: 'center',
    });
    const crown = await spawnSvgSticker('crown', '#fbbf24');
    if (crown) {
      crown.set({ left: cx - 44 * s, top: cy - 174 * s, scaleX: 0.34 * s, scaleY: 0.34 * s });
    }
    const divider = new fabric.Line([-125 * s, 0, 125 * s, 0], {
      left: cx,
      top: cy + 96 * s,
      stroke: '#fed7aa',
      strokeWidth: 2,
      strokeDashArray: [6, 5],
      originX: 'center',
      originY: 'center',
    });
    const eventTitle = new fabric.IText(isThai ? 'งานเปิดตัวสินค้า 2026' : 'LAUNCH EVENT 2026', {
      left: cx,
      top: cy + 132 * s,
      fontFamily: 'Prompt',
      fontSize: Math.round(18 * s),
      fontWeight: '700',
      fill: '#18181b',
      originX: 'center',
      originY: 'center',
    });
    const eventSub = new fabric.IText(isThai ? 'แสดง QR นี้ที่จุดลงทะเบียน' : 'Present this QR at check-in', {
      left: cx,
      top: cy + 164 * s,
      fontFamily: 'Sarabun',
      fontSize: Math.round(13 * s),
      fontWeight: '600',
      fill: '#71717a',
      originX: 'center',
      originY: 'center',
    });
    canvas.add(card, vipPill, vipText, divider, eventTitle, eventSub);
    if (crown) canvas.add(crown);
    positionQr(0, -28, 198);
  }

  // 11. Coffee Craft Standee
  else if (templateId === 'coffee-craft') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 320 * s, height: 432 * s, rx: 28 * s, ry: 28 * s,
      fill: '#fef3c7', stroke: '#92400e', strokeWidth: 2, originX: 'center', originY: 'center',
      shadow: new fabric.Shadow({ color: 'rgba(120,53,15,0.12)', blur: 24, offsetX: 0, offsetY: 10 }),
    });
    const icon = await spawnSvgSticker('coffee', '#78350f');
    if (icon) icon.set({ left: cx, top: cy - 168 * s, scaleX: 0.56 * s, scaleY: 0.56 * s });
    const title = new fabric.IText(isThai ? 'เมนูเครื่องดื่ม & เบเกอรี่' : 'CRAFT COFFEE MENU', {
      left: cx, top: cy + 124 * s, fontFamily: 'Prompt', fontSize: Math.round(18 * s), fontWeight: '700', fill: '#451a03', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนเพื่อสั่งล่วงหน้าได้เลย' : 'Scan to browse our daily roast', {
      left: cx, top: cy + 156 * s, fontFamily: 'Sarabun', fontSize: Math.round(13 * s), fontWeight: '600', fill: '#78350f', originX: 'center', originY: 'center',
    });
    canvas.add(card, title, sub);
    if (icon) canvas.add(icon);
    positionQr(0, -18, 204);
  }

  // 12. Hotel Guest Wi-Fi
  else if (templateId === 'hotel-wifi') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 324 * s, height: 428 * s, rx: 24 * s, ry: 24 * s,
      fill: '#f8fafc', stroke: '#0f172a', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const header = new fabric.Rect({
      left: cx, top: cy - 170 * s, width: 220 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#0f172a', originX: 'center', originY: 'center',
    });
    const label = new fabric.IText(isThai ? 'GUEST WI-FI' : 'GUEST WI-FI', {
      left: cx, top: cy - 170 * s, fontFamily: 'Inter', fontSize: Math.round(15 * s), fontWeight: '700', fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const room = new fabric.IText(isThai ? 'ยินดีต้อนรับสู่ห้องพักของคุณ' : 'Welcome to your stay', {
      left: cx, top: cy + 124 * s, fontFamily: 'Prompt', fontSize: Math.round(16 * s), fontWeight: '700', fill: '#0f172a', originX: 'center', originY: 'center',
    });
    const pass = new fabric.IText(isThai ? 'สแกนเพื่อเชื่อมต่ออัตโนมัติ' : 'Scan to connect instantly', {
      left: cx, top: cy + 154 * s, fontFamily: 'Sarabun', fontSize: Math.round(13 * s), fill: '#64748b', originX: 'center', originY: 'center',
    });
    canvas.add(card, header, label, room, pass);
    positionQr(0, -20, 202);
  }

  // 13. PromptPay Navy / Gold
  else if (templateId === 'promptpay-gold') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 320 * s, height: 438 * s, rx: 26 * s, ry: 26 * s,
      fill: '#eff6ff', stroke: '#1e3a8a', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const topBar = new fabric.Rect({
      left: cx, top: cy - 172 * s, width: 236 * s, height: 40 * s, rx: 20 * s, ry: 20 * s,
      fill: '#1e3a8a', originX: 'center', originY: 'center',
    });
    const topText = new fabric.IText(isThai ? 'พร้อมเพย์ · PromptPay' : 'THAI QR PAYMENT', {
      left: cx, top: cy - 172 * s, fontFamily: 'Prompt', fontSize: Math.round(15 * s), fontWeight: '700', fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const acc = new fabric.IText(isThai ? 'ชื่อบัญชี: ร้านของคุณ' : 'Account: Your Shop', {
      left: cx, top: cy + 126 * s, fontFamily: 'Prompt', fontSize: Math.round(17 * s), fontWeight: '700', fill: '#1e3a8a', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'สแกนจ่ายได้ทุกแอปธนาคาร' : 'Accepted by all mobile banks', {
      left: cx, top: cy + 158 * s, fontFamily: 'Sarabun', fontSize: Math.round(13 * s), fill: '#3b82f6', originX: 'center', originY: 'center',
    });
    canvas.add(card, topBar, topText, acc, sub);
    positionQr(0, -20, 202);
  }

  // 14. Delivery Order Card
  else if (templateId === 'delivery-order') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 320 * s, height: 430 * s, rx: 28 * s, ry: 28 * s,
      fill: '#f0fdf4', stroke: '#16a34a', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const pill = new fabric.Rect({
      left: cx, top: cy - 168 * s, width: 224 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#16a34a', originX: 'center', originY: 'center',
    });
    const title = new fabric.IText(isThai ? 'สั่งเดลิเวอรี ส่งตรงถึงบ้าน' : 'ORDER DELIVERY', {
      left: cx, top: cy - 168 * s, fontFamily: 'Prompt', fontSize: Math.round(14 * s), fontWeight: '700', fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'เปิดรับออเดอร์ทุกวัน 09:00–21:00' : 'Open daily 09:00 – 21:00', {
      left: cx, top: cy + 136 * s, fontFamily: 'Sarabun', fontSize: Math.round(14 * s), fontWeight: '600', fill: '#166534', originX: 'center', originY: 'center',
    });
    canvas.add(card, pill, title, sub);
    positionQr(0, -16, 206);
  }

  // 15. LINE OA Add Friend
  else if (templateId === 'line-oa') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 318 * s, height: 428 * s, rx: 28 * s, ry: 28 * s,
      fill: '#ffffff', stroke: '#06c755', strokeWidth: 2.5, originX: 'center', originY: 'center',
    });
    const badge = new fabric.Rect({
      left: cx, top: cy - 168 * s, width: 210 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#06c755', originX: 'center', originY: 'center',
    });
    const topLabel = new fabric.IText(isThai ? 'แอดไลน์ร้านเรา' : 'ADD US ON LINE', {
      left: cx, top: cy - 168 * s, fontFamily: 'Prompt', fontSize: Math.round(15 * s), fontWeight: '700', fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const handle = new fabric.IText('@yourlineoa', {
      left: cx, top: cy + 128 * s, fontFamily: 'Inter', fontSize: Math.round(19 * s), fontWeight: '700', fill: '#18181b', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'รับโปรโมชันและสะสมแต้มพิเศษ' : 'Get exclusive coupons & updates', {
      left: cx, top: cy + 158 * s, fontFamily: 'Sarabun', fontSize: Math.round(13 * s), fill: '#52525b', originX: 'center', originY: 'center',
    });
    canvas.add(card, badge, topLabel, handle, sub);
    positionQr(0, -18, 202);
  }

  // 16. Instagram Follow Card
  else if (templateId === 'ig-follow') {
    const card = new fabric.Rect({
      left: cx, top: cy, width: 318 * s, height: 428 * s, rx: 28 * s, ry: 28 * s,
      fill: '#fdf2f8', stroke: '#e1306c', strokeWidth: 2, originX: 'center', originY: 'center',
    });
    const badge = new fabric.Rect({
      left: cx, top: cy - 168 * s, width: 210 * s, height: 38 * s, rx: 19 * s, ry: 19 * s,
      fill: '#e1306c', originX: 'center', originY: 'center',
    });
    const topLabel = new fabric.IText(isThai ? 'ติดตาม Instagram' : 'FOLLOW ON IG', {
      left: cx, top: cy - 168 * s, fontFamily: 'Prompt', fontSize: Math.round(15 * s), fontWeight: '700', fill: '#ffffff', originX: 'center', originY: 'center',
    });
    const handle = new fabric.IText('@yourbrand.ig', {
      left: cx, top: cy + 128 * s, fontFamily: 'Inter', fontSize: Math.round(19 * s), fontWeight: '700', fill: '#831843', originX: 'center', originY: 'center',
    });
    const sub = new fabric.IText(isThai ? 'แท็กสตอรี่รับส่วนลดพิเศษ!' : 'Tag us in your story!', {
      left: cx, top: cy + 158 * s, fontFamily: 'Sarabun', fontSize: Math.round(13 * s), fill: '#be185d', originX: 'center', originY: 'center',
    });
    canvas.add(card, badge, topLabel, handle, sub);
    positionQr(0, -18, 202);
  }

  if (liveQr) canvas.bringObjectToFront(liveQr);
  canvas.discardActiveObject();
  canvas.requestRenderAll();
}
