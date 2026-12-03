'use client';

import * as fabric from 'fabric';
import {
  buildStyleFromTemplate,
  QR_TEMPLATES,
  type QrTemplateDefinition,
} from '@/features/qr-generator/templates';
import type { QrContentType, QrStyleConfig } from '@/features/qr-generator/types';
import { renderQrToDataUrl } from '@/features/qr-generator/utils/exportQr';
import { ensureWorkspaceFontsLoaded } from './elements';
import {
  applyGeneratorTemplateAsModular,
  applyModularTemplate,
  buildStyleFromModularTemplate,
  MODULAR_TEMPLATE_CATALOG,
  type WorkspaceFabricObject,
} from './templates';
import {
  LIVE_QR_OBJECT_ID,
  type ModularTemplateCategory,
  type ModularTemplateId,
} from './types';

export interface UnifiedTemplateItem {
  /** Unique template ID used identically across Generator & Canvas */
  id: string;
  source: 'modular' | 'classic';
  category: Exclude<ModularTemplateCategory, 'all' | 'thai'>;
  collection?: 'thai';
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  accent: string;
  bg: string;
  dark?: boolean;
  modularId?: Exclude<ModularTemplateId, 'qr-only'>;
  classicDef?: QrTemplateDefinition;
}

function mapClassicCategory(
  cat: QrTemplateDefinition['category']
): Exclude<ModularTemplateCategory, 'all' | 'thai'> {
  if (cat === 'wifi' || cat === 'food') return 'cafe';
  if (cat === 'payment') return 'payment';
  if (cat === 'social' || cat === 'promo') return 'social';
  return 'business';
}

const MODULAR_LABELS: Record<
  Exclude<ModularTemplateId, 'qr-only'>,
  { nameEn: string; nameTh: string; descEn: string; descTh: string }
> = {
  'minimal-card': {
    nameEn: 'Minimalist Card',
    nameTh: 'การ์ดมินิมอล',
    descEn: 'White rounded card + accent bar',
    descTh: 'การ์ดขาวขอบมน + แถบสี',
  },
  'cafe-wifi': {
    nameEn: 'Cafe Wi-Fi',
    nameTh: 'ป้าย Wi-Fi คาเฟ่',
    descEn: 'Wi-Fi badge + Network & Password',
    descTh: 'ชื่อ Wi-Fi + รหัสผ่าน + ไอคอน',
  },
  'restaurant-menu': {
    nameEn: 'Digital Menu',
    nameTh: 'เมนูร้านอาหาร',
    descEn: 'Table menu standee + utensils',
    descTh: 'ป้ายสแกนดูเมนู + หมายเลขโต๊ะ',
  },
  'coffee-craft': {
    nameEn: 'Artisan Coffee',
    nameTh: 'คาเฟ่คราฟต์',
    descEn: 'Warm espresso card + roast header',
    descTh: 'การ์ดโทนกาแฟอบอุ่น + ป้ายเมนู',
  },
  'hotel-wifi': {
    nameEn: 'Hotel / Guest Wi-Fi',
    nameTh: 'Wi-Fi โรงแรม / ที่พัก',
    descEn: 'Minimalist navy & gold room Wi-Fi',
    descTh: 'การ์ดโทนกรม-ทอง สำหรับห้องพัก',
  },
  'payment-standee': {
    nameEn: 'Payment Standee',
    nameTh: 'ป้ายตั้งโต๊ะรับเงิน',
    descEn: 'Scan to Pay + PromptPay label',
    descTh: 'สแกนชำระเงิน + PromptPay',
  },
  'promptpay-gold': {
    nameEn: 'PromptPay Gold',
    nameTh: 'ป้ายพร้อมเพย์พรีเมียม',
    descEn: 'Navy & gold Thai payment standee',
    descTh: 'ป้ายรับเงินโทนกรม-ทอง เรียบหรู',
  },
  'tip-jar': {
    nameEn: 'Tip Jar / Support',
    nameTh: 'ป้ายทิป / สนับสนุน',
    descEn: 'Warm card + heart icon + thanks',
    descTh: 'การ์ดหัวใจ + ข้อความขอบคุณ',
  },
  'delivery-order': {
    nameEn: 'Order & Delivery',
    nameTh: 'สั่งอาหาร / เดลิเวอรี',
    descEn: 'Scan to order fast + takeaway badge',
    descTh: 'ป้ายสแกนสั่งไว พร้อมแบนเนอร์',
  },
  'social-promo': {
    nameEn: 'Social Promo',
    nameTh: 'โปรโมตโซเชียล',
    descEn: 'Bold headline + curved arrow',
    descTh: 'หัวข้อตัวหนา + ลูกศร (ไร้กรอบ)',
  },
  'line-oa': {
    nameEn: 'Add LINE OA',
    nameTh: 'เพิ่มเพื่อน LINE OA',
    descEn: 'LINE green card + Add Friend CTA',
    descTh: 'การ์ดเขียว LINE + ป้ายแอดไลน์',
  },
  'ig-follow': {
    nameEn: 'Follow Instagram',
    nameTh: 'ติดตาม Instagram',
    descEn: 'Pink-orange IG card + handle badge',
    descTh: 'การ์ดชมพู-ส้ม + ชื่อแอคเคาท์ IG',
  },
  'google-review': {
    nameEn: '5-Star Review',
    nameTh: 'ชวนรีวิว 5 ดาว',
    descEn: '5 stars + review invite card',
    descTh: 'ดาว 5 ดวง + ชวนรีวิวร้าน',
  },
  'flash-sale': {
    nameEn: 'Flash Sale 20%',
    nameTh: 'ป้ายลดราคา Flash Sale',
    descEn: 'Bold orange discount banner',
    descTh: 'แบนเนอร์ลด 20% + รับคูปอง',
  },
  'business-card': {
    nameEn: 'Business Card',
    nameTh: 'นามบัตรดิจิทัล',
    descEn: 'Sleek dark horizontal card',
    descTh: 'การ์ดแนวนอนโทนดำ-ส้มสุดหรู',
  },
  'event-pass': {
    nameEn: 'Event VIP Pass',
    nameTh: 'บัตรเข้างาน VIP',
    descEn: 'Dashed ticket + VIP badge',
    descTh: 'กรอบเส้นประ + ป้าย VIP PASS',
  },
  'editorial-pay': {
    nameEn: 'Editorial Stone Pay',
    nameTh: 'ป้ายชำระเงินสไตล์มินิมอลหรู',
    descEn: 'Warm neutral poster + shadow card',
    descTh: 'พื้นครีมอบอุ่น + การ์ดมีมิติเงา',
  },
  'mono-grid-menu': {
    nameEn: 'Bold Geometric Menu',
    nameTh: 'ป้ายเมนูกราฟิกขาว-ดำ',
    descEn: 'High-contrast monochrome menu card',
    descTh: 'กรอบกราฟิกขาว-ดำ สะดุดตา',
  },
  'olive-checkout': {
    nameEn: 'Olive Checkout Card',
    nameTh: 'ป้ายชำระเงินทูโทนเขียวมะกอก',
    descEn: 'Two-block header + scan corners',
    descTh: 'หัวข้อแถบสี + มุมสแกนคมชัด',
  },
  'berry-sweet-pay': {
    nameEn: 'Sweet Pastel Pay',
    nameTh: 'ป้ายโอนเงินชมพูพาสเทล',
    descEn: 'Blossom accents + thank-you bubble',
    descTh: 'ดอกไม้พาสเทล + กล่องคำพูดขอบคุณ',
  },
  'retro-blob-order': {
    nameEn: 'Retro Organic Order',
    nameTh: 'โปสเตอร์สั่งอาหารสไตล์เรโทร',
    descEn: 'Emerald organic shape + starburst',
    descTh: 'พื้นหลังโค้งสีเขียวเข้ม + ป้ายแฉก',
  },
  'rose-arch-pay': {
    nameEn: 'Boutique Curve Pay',
    nameTh: 'ป้ายรับเงินโทนโรสโกลด์',
    descEn: 'Ornament divider + soft wave bottom',
    descTh: 'เส้นคั่นหรู + คลื่นโค้งด้านล่าง',
  },
  'civic-megaphone': {
    nameEn: 'Event & Campaign',
    nameTh: 'ป้ายประกาศกิจกรรม / ประชาสัมพันธ์',
    descEn: 'Megaphone icon + royal blue wave',
    descTh: 'ไอคอนโทรโข่ง + คลื่นสีน้ำเงินสดใส',
  },
  'pop-sticker-scan': {
    nameEn: 'Pop Sticker Badge',
    nameTh: 'สติกเกอร์สแกนสไตล์ป๊อป',
    descEn: 'Starburst seal + angled QR tape',
    descTh: 'ป้ายแฉก + QR เอียงเก๋ + แถบเว็บไซต์',
  },
  'amber-square-frame': {
    nameEn: '4-Side Square Sticker',
    nameTh: 'สติกเกอร์กรอบสแกน 4 ด้าน',
    descEn: 'Bold yellow sticker with 4-edge text',
    descTh: 'สติกเกอร์เหลืองสด ข้อความรอบ 4 ด้าน',
  },
  'split-brand-card': {
    nameEn: 'Minimal Split Card',
    nameTh: 'นามบัตรแนวนอนแบ่งสัดส่วน',
    descEn: 'Clean hairline split headline & QR',
    descTh: 'เส้นแบ่งเรียบเท่ ซ้ายหัวข้อ ขวา QR',
  },
  'pastel-bank-pay': {
    nameEn: 'Pastel Bank Transfer',
    nameTh: 'ป้ายเลขบัญชีโอนเงินพาสเทล',
    descEn: 'Editable account name & number pills',
    descTh: 'มีช่องแก้ชื่อบัญชีและเลขบัญชีครบ',
  },
  'emerald-survey': {
    nameEn: 'Satisfaction Survey',
    nameTh: 'ป้ายแบบประเมินความพึงพอใจ (เขียว)',
    descEn: 'Emerald frame + verified check icon',
    descTh: 'กรอบเขียวมรกต + ไอคอนยืนยัน + เบอร์โทร',
  },
  'sunshine-feedback': {
    nameEn: 'Feedback Standee Gold',
    nameTh: 'ป้ายแบบประเมินความพึงพอใจ (เหลือง)',
    descEn: 'Golden panel + floating scan pill',
    descTh: 'กรอบเหลืองทอง + แคปซูลสแกน + ถูกใจ',
  },
  'ribbon-vip-promo': {
    nameEn: 'Ribbon Promo Card',
    nameTh: 'ป้ายโปรโมชันริบบิ้นส้ม',
    descEn: 'Folded ribbon header + gift reward',
    descTh: 'หัวริบบิ้น + มุมสแกน + ไอคอนของขวัญ',
  },
  'thai-chakkraphat': {
    nameEn: 'Chakkraphat Gold',
    nameTh: 'จักรพรรดิ (ลายรดน้ำ)',
    descEn: 'Obsidian & metallic gold Yomum frame',
    descTh: 'พื้นดำลายรดน้ำทอง กรอบย่อมุมไม้สิบสอง',
  },
  'thai-chakri': {
    nameEn: 'Chakri Elegance',
    nameTh: 'จักรี (เรียบหรู)',
    descEn: 'Ivory cream + sabai drape & pikul',
    descTh: 'ครีมงาช้าง ประดับแถบสไบและดอกพิกุล',
  },
  'thai-siwalai': {
    nameEn: 'Siwalai Royal',
    nameTh: 'ศิวาลัย (แดงชาด-ทอง)',
    descEn: 'Vermilion red + Thai pointed arch',
    descTh: 'แดงชาดกรอบซุ้มโค้งไทย เส้นลูกแก้วทอง',
  },
  'thai-boromphiman': {
    nameEn: 'Boromphiman Classic',
    nameTh: 'บรมพิมาน (กรม-ทอง)',
    descEn: 'Royal navy + prachayam corner frame',
    descTh: 'น้ำเงินกรมท่า กรอบดอกประจำยามสีทอง',
  },
  'thai-dusit': {
    nameEn: 'Dusit Modern',
    nameTh: 'ดุสิต (ชมพูกลีบบัว)',
    descEn: 'Lotus pink + rose gold pikul accents',
    descTh: 'ชมพูกลีบบัว โรสโกลด์ สไตล์โมเดิร์น',
  },
  'thai-chitralada': {
    nameEn: 'Chitralada Clean',
    nameTh: 'จิตรลดา (เขียวศิลาดล)',
    descEn: 'Celadon silk weave + chamfered frame',
    descTh: 'เขียวศิลาดล ลายทอผ้าไหม กรอบตัดมุม',
  },
  'thai-rueanton': {
    nameEn: 'Ruean Ton Craft',
    nameTh: 'เรือนต้น (ครามสยาม)',
    descEn: 'Raw cotton & indigo khit weave strip',
    descTh: 'ฝ้ายดิบครามสยาม เชิงผ้าขิดสไตล์คราฟต์',
  },
  'thai-amarin': {
    nameEn: 'Amarin Silk',
    nameTh: 'อมรินทร์ (ม่วงไหมไทย)',
    descEn: 'Plum silk + krajang corners & seal',
    descTh: 'ม่วงเม็ดมะปราง มุมกระจังและตราชุดไทย',
  },
  'thai-isan': {
    nameEn: 'Isan Khit Graphic',
    nameTh: 'มัดหมี่ & ขิด (อีสาน)',
    descEn: 'Terracotta & cream bold khit borders',
    descTh: 'ครีมอิฐแดง แถบผ้าขิดบน-ล่างสไตล์กราฟิก',
  },
  'thai-siampop': {
    nameEn: 'Siam Pop Cafe',
    nameTh: 'สยามป๊อป (คาเฟ่ไทย)',
    descEn: 'Warm butter + lotus line & banana leaf',
    descTh: 'ครีมเนย เขียวใบตอง ประดับดอกบัวลายเส้น',
  },
};

/**
 * Single unified template library shared 100% identically between Generator & Canvas
 * (16 Canva-designed modular layouts + 32 classic QR presets = 48 editable templates).
 */
export const UNIFIED_TEMPLATE_CATALOG: UnifiedTemplateItem[] = [
  ...MODULAR_TEMPLATE_CATALOG.filter(
    (m): m is typeof m & { id: Exclude<ModularTemplateId, 'qr-only'> } =>
      m.id !== 'qr-only'
  ).map((m): UnifiedTemplateItem => {
    const labels = MODULAR_LABELS[m.id];
    return {
      id: `modular:${m.id}`,
      source: 'modular',
      category: m.category,
      collection: m.collection,
      nameEn: labels.nameEn,
      nameTh: labels.nameTh,
      descEn: labels.descEn,
      descTh: labels.descTh,
      accent: m.accent,
      bg: m.bg,
      dark: m.dark,
      modularId: m.id,
    };
  }),
  ...QR_TEMPLATES.map((tpl): UnifiedTemplateItem => ({
    id: tpl.id,
    source: 'classic',
    category: mapClassicCategory(tpl.category),
    nameEn: tpl.nameEn,
    nameTh: tpl.nameTh,
    descEn: tpl.frameSubtitleEn,
    descTh: tpl.frameSubtitleTh,
    accent: tpl.style.frameColor ?? tpl.style.foregroundColor ?? '#f97316',
    bg: tpl.style.backgroundColor ?? '#ffffff',
    classicDef: tpl,
  })),
];

export function findUnifiedTemplate(
  id: string | null
): UnifiedTemplateItem | undefined {
  if (!id) return undefined;
  return UNIFIED_TEMPLATE_CATALOG.find((item) => item.id === id);
}

/**
 * Builds the matching QrStyleConfig + suggestedType for any unified template ID
 * so Generator preview and Canvas QR colors/logo/dots stay 100% synchronized.
 */
export function buildStyleFromUnifiedTemplate(
  item: UnifiedTemplateItem,
  locale: string
): { style: QrStyleConfig; suggestedType: QrContentType } {
  const isThai = locale === 'th';
  if (item.source === 'modular' && item.modularId) {
    return buildStyleFromModularTemplate(item.modularId, isThai);
  }
  if (item.classicDef) {
    return {
      style: buildStyleFromTemplate(item.classicDef, locale),
      suggestedType: item.classicDef.suggestedType,
    };
  }
  return buildStyleFromModularTemplate('minimal-card', isThai);
}

/**
 * Spawns ANY unified template (whether modular or classic) onto the Fabric.js Canvas
 * as 100% separate, unlocked, piece-by-piece editable objects!
 */
export async function applyUnifiedTemplateToCanvas(
  canvas: fabric.StaticCanvas,
  item: UnifiedTemplateItem,
  isThai: boolean
): Promise<void> {
  if (item.source === 'modular' && item.modularId) {
    await applyModularTemplate(canvas as unknown as fabric.Canvas, item.modularId, isThai);
    return;
  }
  if (item.classicDef) {
    await applyGeneratorTemplateAsModular(
      canvas as unknown as fabric.Canvas,
      item.classicDef,
      isThai
    );
  }
}

/**
 * Single-Engine Preview Renderer:
 * Renders ANY unified template offscreen using the EXACT SAME Fabric.js template engine
 * as Canvas, so the Generator preview and Canvas editor are 100% pixel-for-pixel identical!
 */
export async function renderUnifiedTemplatePreview(
  item: UnifiedTemplateItem,
  payload: string,
  styleConfig: QrStyleConfig,
  isThai: boolean
): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  await ensureWorkspaceFontsLoaded();

  const el = document.createElement('canvas');
  el.width = 480;
  el.height = 540;
  const staticCanvas = new fabric.StaticCanvas(el, {
    width: 480,
    height: 540,
    backgroundColor: '',
  });

  try {
    const bareQrStyle: QrStyleConfig = { ...styleConfig, frameStyle: 'none' };
    const qrDataUrl = await renderQrToDataUrl(payload, bareQrStyle, 768);
    const qrImg = (await fabric.FabricImage.fromURL(qrDataUrl, {
      crossOrigin: 'anonymous',
    })) as WorkspaceFabricObject;
    qrImg.qrObjectId = LIVE_QR_OBJECT_ID;
    qrImg.set({
      left: 240,
      top: 270,
      originX: 'center',
      originY: 'center',
    });
    staticCanvas.add(qrImg);

    await applyUnifiedTemplateToCanvas(staticCanvas, item, isThai);
    staticCanvas.renderAll();

    // Auto-crop tightly around all spawned objects (+16px margin)
    const objs = staticCanvas.getObjects();
    if (objs.length === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const o of objs) {
      o.setCoords();
      const r = o.getBoundingRect();
      minX = Math.min(minX, r.left);
      minY = Math.min(minY, r.top);
      maxX = Math.max(maxX, r.left + r.width);
      maxY = Math.max(maxY, r.top + r.height);
    }
    const pad = 14;
    const left = Math.max(0, Math.floor(minX - pad));
    const top = Math.max(0, Math.floor(minY - pad));
    const width = Math.min(480 - left, Math.ceil(maxX - minX + pad * 2));
    const height = Math.min(540 - top, Math.ceil(maxY - minY + pad * 2));

    return staticCanvas.toDataURL({
      format: 'png',
      left,
      top,
      width: Math.max(64, width),
      height: Math.max(64, height),
      multiplier: 2,
    });
  } catch (err) {
    console.error('Unified template preview render failed:', err);
    return null;
  } finally {
    staticCanvas.dispose();
  }
}

const THUMBNAIL_CACHE = new Map<string, string>();
const THUMBNAIL_INFLIGHT = new Map<string, Promise<string | null>>();
const SAMPLE_QR_CACHE = new Map<string, string>();

const THUMB_QUEUE: Array<() => void> = [];
let activeThumbJobs = 0;
const MAX_CONCURRENT_THUMBS = 2;

function enqueueThumbJob<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      activeThumbJobs += 1;
      fn()
        .then(resolve, reject)
        .finally(() => {
          activeThumbJobs -= 1;
          const next = THUMB_QUEUE.shift();
          if (next) next();
        });
    };
    if (activeThumbJobs < MAX_CONCURRENT_THUMBS) {
      run();
    } else {
      THUMB_QUEUE.push(run);
    }
  });
}

export function getCachedUnifiedThumbnail(
  itemId: string,
  isThai: boolean
): string | null {
  return THUMBNAIL_CACHE.get(`${itemId}:${isThai ? 'th' : 'en'}`) ?? null;
}

/**
 * Fast, cached, queued real Fabric.js thumbnail renderer for Template Galleries
 * (shared across both Generator and Canvas so each template renders at most once per session).
 */
export function renderUnifiedTemplateThumbnail(
  item: UnifiedTemplateItem,
  isThai: boolean
): Promise<string | null> {
  const key = `${item.id}:${isThai ? 'th' : 'en'}`;
  const cached = THUMBNAIL_CACHE.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = THUMBNAIL_INFLIGHT.get(key);
  if (existing) return existing;

  const job = enqueueThumbJob(async () => {
    if (typeof document === 'undefined') return null;
    await ensureWorkspaceFontsLoaded();

    const { style } = buildStyleFromUnifiedTemplate(item, isThai ? 'th' : 'en');
    const bareQrStyle: QrStyleConfig = { ...style, frameStyle: 'none' };
    const qrKey = `${bareQrStyle.colorMode}|${bareQrStyle.foregroundColor}|${bareQrStyle.gradientStart}|${bareQrStyle.gradientEnd}|${bareQrStyle.backgroundColor}|${bareQrStyle.dotType}|${bareQrStyle.cornerSquareType}|${bareQrStyle.logoPreset}|${bareQrStyle.logoDataUrl ? bareQrStyle.logoDataUrl.length : 0}`;

    let qrDataUrl = SAMPLE_QR_CACHE.get(qrKey);
    if (!qrDataUrl) {
      qrDataUrl = await renderQrToDataUrl(
        'https://qreating.app',
        bareQrStyle,
        280
      );
      SAMPLE_QR_CACHE.set(qrKey, qrDataUrl);
    }

    const el = document.createElement('canvas');
    el.width = 480;
    el.height = 540;
    const staticCanvas = new fabric.StaticCanvas(el, {
      width: 480,
      height: 540,
      backgroundColor: '',
    });

    try {
      const qrImg = (await fabric.FabricImage.fromURL(qrDataUrl, {
        crossOrigin: 'anonymous',
      })) as WorkspaceFabricObject;
      qrImg.qrObjectId = LIVE_QR_OBJECT_ID;
      qrImg.set({
        left: 240,
        top: 270,
        originX: 'center',
        originY: 'center',
      });
      staticCanvas.add(qrImg);

      await applyUnifiedTemplateToCanvas(staticCanvas, item, isThai);
      staticCanvas.renderAll();

      const objs = staticCanvas.getObjects();
      if (objs.length === 0) return null;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const o of objs) {
        o.setCoords();
        const r = o.getBoundingRect();
        minX = Math.min(minX, r.left);
        minY = Math.min(minY, r.top);
        maxX = Math.max(maxX, r.left + r.width);
        maxY = Math.max(maxY, r.top + r.height);
      }
      const pad = 12;
      const left = Math.max(0, Math.floor(minX - pad));
      const top = Math.max(0, Math.floor(minY - pad));
      const width = Math.min(480 - left, Math.ceil(maxX - minX + pad * 2));
      const height = Math.min(540 - top, Math.ceil(maxY - minY + pad * 2));

      const dataUrl = staticCanvas.toDataURL({
        format: 'png',
        left,
        top,
        width: Math.max(64, width),
        height: Math.max(64, height),
        multiplier: 0.75,
      });
      if (dataUrl) {
        THUMBNAIL_CACHE.set(key, dataUrl);
      }
      return dataUrl;
    } catch (err) {
      console.error('Template thumbnail render failed:', item.id, err);
      return null;
    } finally {
      staticCanvas.dispose();
    }
  }).finally(() => {
    THUMBNAIL_INFLIGHT.delete(key);
  });

  THUMBNAIL_INFLIGHT.set(key, job);
  return job;
}
