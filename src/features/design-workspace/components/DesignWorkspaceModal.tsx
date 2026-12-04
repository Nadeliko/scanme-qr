'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import * as fabric from 'fabric';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpToLine,
  Bold,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Circle as CircleIcon,
  ClipboardPaste,
  Copy,
  Crop,
  Crown,
  Diamond,
  Download,
  FileImage,
  FileText,
  GripVertical,
  Hand,
  Hexagon,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutTemplate,
  Lock,
  Maximize2,
  Minus,
  MoreHorizontal,
  Pencil,
  Pentagon,
  QrCode,
  Redo2,
  RotateCcw,
  Shapes,
  Sliders,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { QReatingLogo } from '@/components/brand/QReatingLogo';
import { PostDownloadModal } from '@/components/monetization/PostDownloadModal';
import {
  CustomizationDock,
  type CustomizeTabKey,
} from '@/features/qr-generator/components/CustomizationDock';
import { QrInputForm } from '@/features/qr-generator/components/QrInputForm';
import { QrTypeTabs } from '@/features/qr-generator/components/QrTypeTabs';
import {
  LOGO_CATEGORY_GROUPS,
  PRESET_LOGO_DATA_URLS,
} from '@/features/qr-generator/constants';
import type { LogoCategoryId } from '@/features/qr-generator/logos';
import type {
  BuiltInLogoId,
  ExportFormat,
  QrContentType,
  QrFormState,
  QrStyleConfig,
} from '@/features/qr-generator/types';
import { renderQrToDataUrl } from '@/features/qr-generator/utils/exportQr';
import { usePathname, useRouter, type AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics/trackEvent';
import {
  ensureAllCatalogFontsRequested,
  ensureFontLoaded,
  ensureWorkspaceFontsLoaded,
  THAI_IMAGE_ORNAMENTS,
  WORKSPACE_STICKERS,
  type StickerIconId,
  type ThaiImageOrnamentDef,
} from '../elements';
import {
  exportWorkspaceCanvas,
  type WorkspaceExportMode,
  type WorkspaceExportResult,
} from '../exportCanvas';
import {
  buildShapeSvgPath,
  DEFAULT_PHOTO_FRAME_STATE,
  PHOTO_FRAME_SHAPES,
  renderCroppedPhotoDataUrl,
  renderEmptyPhotoFrameDataUrl,
} from '../photoFrames';
import {
  computeAndApplyRotationSnap,
  computeAndApplySnapGuides,
  drawRotationGuideOverlay,
  drawSnapGuidesOverlay,
  type ActiveRotationGuide,
  type ActiveSnapGuides,
} from '../snapGuides';
import {
  applyModularTemplate,
  spawnSvgSticker,
  type WorkspaceFabricObject,
} from '../templates';
import {
  applyUnifiedTemplateToCanvas,
  buildStyleFromUnifiedTemplate,
  findUnifiedTemplate,
  UNIFIED_TEMPLATE_CATALOG,
  type UnifiedTemplateItem,
} from '../unifiedTemplates';
import { UnifiedTemplateThumbnail } from './UnifiedTemplateThumbnail';
import {
  LIVE_QR_OBJECT_ID,
  resolveLocalScriptCode,
  SERIALIZED_CUSTOM_PROPS,
  WORKSPACE_FONTS,
  type MobileDockTab,
  type ModularTemplateCategory,
  type ModularTemplateId,
  type PhotoFrameShape,
  type PhotoFrameState,
  type SelectedObjectProps,
  type WorkspaceSidebarTab,
} from '../types';
import { PhotoCropModal } from './PhotoCropModal';

interface DesignWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: string;
  activeType: QrContentType;
  onSelectType: (type: QrContentType) => void;
  formState: QrFormState;
  onFormChange: <K extends QrContentType>(
    type: K,
    nextValue: QrFormState[K]
  ) => void;
  showPromptPay: boolean;
  isLoggedIn: boolean;
  onSaveToAccount: (
    customLabel?: string,
    extraStyle?: Partial<QrStyleConfig>
  ) => Promise<boolean>;
  styleConfig: QrStyleConfig;
  onStyleChange: (next: QrStyleConfig) => void;
  onResetStyle: () => void;
  activeTemplateId: string | null;
  initialCanvasJson?: string | null;
  onApplyQrTemplate: (
    nextStyle: QrStyleConfig,
    templateId: string,
    suggestedType: QrContentType
  ) => void;
}

function mapStudioTemplateToModular(
  studioTemplateId: string | null
): ModularTemplateId | null {
  if (!studioTemplateId) return null;
  if (studioTemplateId.startsWith('wifi')) return 'cafe-wifi';
  if (studioTemplateId.startsWith('pay')) return 'payment-standee';
  if (
    studioTemplateId.startsWith('social') ||
    studioTemplateId.startsWith('promo')
  ) {
    return 'social-promo';
  }
  return 'minimal-card';
}

function isWhiteOrEmptyColor(val: unknown): boolean {
  if (!val || typeof val !== 'string') return !val;
  const v = val.trim().toLowerCase();
  if (
    v === '' ||
    v === 'none' ||
    v === 'transparent' ||
    v === 'white' ||
    v === '#fff' ||
    v === '#ffffff'
  ) {
    return true;
  }
  const rgb = v.match(/^rgba?\(\s*255\s*,\s*255\s*,\s*255(?:\s*,\s*[\d.]+)?\s*\)$/);
  return Boolean(rgb);
}

function toHexColor(val: unknown, fallback: string): string {
  if (val && typeof val === 'object' && 'colorStops' in val) {
    const stops = (val as { colorStops?: Array<{ color?: string }> }).colorStops;
    if (stops && stops.length > 0 && stops[0]?.color) {
      return toHexColor(stops[0].color, fallback);
    }
  }
  if (typeof val !== 'string') return fallback;
  const v = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const rgb = v.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i
  );
  if (rgb) {
    const hex = (n: string) =>
      Math.max(0, Math.min(255, Number(n)))
        .toString(16)
        .padStart(2, '0');
    return `#${hex(rgb[1])}${hex(rgb[2])}${hex(rgb[3])}`;
  }
  return fallback;
}

function extractPrimaryColor(obj: fabric.FabricObject): string | null {
  const type = obj.type?.toLowerCase() ?? '';
  if (type === 'group' || type === 'activeselection') {
    const grp = obj as fabric.Group;
    for (const child of grp.getObjects()) {
      const found = extractPrimaryColor(child);
      if (found) return found;
    }
    return null;
  }
  if (type === 'line') {
    if (obj.stroke && !isWhiteOrEmptyColor(obj.stroke)) {
      return toHexColor(obj.stroke, '#18181b');
    }
    return null;
  }
  const hasFill =
    Boolean(obj.fill) &&
    (typeof obj.fill === 'object' || !isWhiteOrEmptyColor(obj.fill));
  if (hasFill) {
    const hex = toHexColor(obj.fill, '');
    if (hex) return hex;
  }
  if (obj.stroke && !isWhiteOrEmptyColor(obj.stroke)) {
    const hex = toHexColor(obj.stroke, '');
    if (hex) return hex;
  }
  if (typeof obj.fill === 'string' && obj.fill.trim() && obj.fill !== 'none' && obj.fill !== 'transparent') {
    return toHexColor(obj.fill, '');
  }
  return null;
}

const WORKSPACE_GRADIENT_PRESETS: Array<{
  id: string;
  start: string;
  end: string;
  angle: number;
}> = [
  { id: 'sunset', start: '#ea580c', end: '#fbbf24', angle: 135 },
  { id: 'ig', start: '#833ab4', end: '#f77737', angle: 135 },
  { id: 'emerald', start: '#065f46', end: '#022c22', angle: 160 },
  { id: 'navy', start: '#1e3a8a', end: '#0f172a', angle: 150 },
  { id: 'rose', start: '#fff1f2', end: '#fecdd3', angle: 160 },
  { id: 'apricot', start: '#fffbf7', end: '#fde4cf', angle: 160 },
  { id: 'line', start: '#059669', end: '#34d399', angle: 135 },
  { id: 'obsidian', start: '#27272a', end: '#09090b', angle: 135 },
];

function buildLinearGradient(
  startColor: string,
  endColor: string,
  angleDeg: number
): fabric.Gradient<'linear'> {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * 0.5;
  const dy = Math.sin(rad) * 0.5;
  return new fabric.Gradient({
    type: 'linear',
    gradientUnits: 'percentage',
    coords: {
      x1: +(0.5 - dx).toFixed(4),
      y1: +(0.5 - dy).toFixed(4),
      x2: +(0.5 + dx).toFixed(4),
      y2: +(0.5 + dy).toFixed(4),
    },
    colorStops: [
      { offset: 0, color: startColor },
      { offset: 1, color: endColor },
    ],
  });
}

function extractGradientInfo(obj: fabric.FabricObject): {
  isGradient: boolean;
  start: string;
  end: string;
  angle: number;
} | null {
  const f = obj.fill as
    | {
        colorStops?: Array<{ offset?: number; color?: string }>;
        coords?: { x1?: number; y1?: number; x2?: number; y2?: number };
      }
    | string
    | null
    | undefined;
  if (f && typeof f === 'object' && Array.isArray(f.colorStops) && f.colorStops.length >= 2) {
    const start = toHexColor(f.colorStops[0]?.color, '#f97316');
    const end = toHexColor(f.colorStops[f.colorStops.length - 1]?.color, '#fbbf24');
    const x1 = f.coords?.x1 ?? 0;
    const y1 = f.coords?.y1 ?? 0;
    const x2 = f.coords?.x2 ?? 1;
    const y2 = f.coords?.y2 ?? 1;
    const angle = Math.round(((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 360) % 360);
    return { isGradient: true, start, end, angle };
  }
  return null;
}

function extractObjectProps(obj: fabric.FabricObject): SelectedObjectProps {
  const wObj = obj as WorkspaceFabricObject;
  const isQr = wObj.qrObjectId === LIVE_QR_OBJECT_ID;
  const type = obj.type?.toLowerCase() ?? '';
  const isText = type === 'i-text' || type === 'itext' || type === 'textbox' || type === 'text';
  const isRect = type === 'rect';
  const isImage = type === 'image';
  const isSvg = type === 'group' || type === 'path';
  const isLine = type === 'line';

  const textObj = obj as fabric.IText;
  const rectObj = obj as fabric.Rect;
  const detectedFill = extractPrimaryColor(obj) ?? toHexColor(obj.fill, '#18181b');
  const gradInfo = extractGradientInfo(obj);

  const isStrokeOnlyPath =
    type === 'path' &&
    (!obj.fill ||
      (typeof obj.fill === 'string' &&
        (obj.fill.trim() === '' ||
          obj.fill.trim().toLowerCase() === 'none' ||
          obj.fill.trim().toLowerCase() === 'transparent')));
  const supportsGradient = !isImage && !isQr && !isLine && !isStrokeOnlyPath;

  return {
    isQr,
    kind: isText ? 'text' : isRect ? 'rect' : isImage ? 'image' : isSvg ? 'svg' : 'shape',
    fill: detectedFill,
    fillMode: gradInfo?.isGradient ? 'gradient' : 'solid',
    gradientStart: gradInfo?.start ?? detectedFill,
    gradientEnd: gradInfo?.end ?? '#fbbf24',
    gradientAngle: gradInfo?.angle ?? 135,
    supportsGradient,
    stroke: toHexColor(obj.stroke, '#18181b'),
    strokeWidth: typeof obj.strokeWidth === 'number' ? obj.strokeWidth : 0,
    rx: isRect && typeof rectObj.rx === 'number' ? Math.round(rectObj.rx) : 0,
    opacity: typeof obj.opacity === 'number' ? obj.opacity : 1,
    fontFamily: isText && textObj.fontFamily ? textObj.fontFamily : 'Prompt',
    fontSize: isText && typeof textObj.fontSize === 'number' ? Math.round(textObj.fontSize) : 22,
    fontWeight: isText ? String(textObj.fontWeight ?? 'normal') : 'normal',
    fontStyle: isText ? String(textObj.fontStyle ?? 'normal') : 'normal',
    textAlign: isText && textObj.textAlign ? textObj.textAlign : 'center',
    photoFrameEmpty: Boolean(wObj.photoFrameEmpty),
    photoCrop: wObj.photoCrop ? { ...wObj.photoCrop } : undefined,
    hasEditablePhoto: Boolean(wObj.photoSrc) && !isQr,
    locked: Boolean(obj.lockMovementX && obj.lockMovementY),
  };
}

export const CANVAS_RESTORE_KEY = 'qreating_canvas_restore_v1';

/**
 * Draws a clear, Canva-style circular white badge with an orange curved Rotate (↻) icon
 * on the top rotation handle (`mtr`) of every selected object.
 */
function renderCanvaRotateControl(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number
): void {
  const r = 13;
  ctx.save();
  ctx.translate(left, top);

  // Soft shadow + white circular badge with orange border
  ctx.shadowColor = 'rgba(0, 0, 0, 0.16)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.75;
  ctx.strokeStyle = '#f97316';
  ctx.stroke();

  // Crisp curved rotate arrow (↻)
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, -Math.PI * 0.75, Math.PI * 0.75, false);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Arrowhead at top-left of arc
  ctx.beginPath();
  ctx.moveTo(-4.5, -6.5);
  ctx.lineTo(-4.5, -2.2);
  ctx.lineTo(-0.5, -3.5);
  ctx.closePath();
  ctx.fillStyle = '#f97316';
  ctx.fill();

  ctx.restore();
}

function drawLockedBadgeOverlay(canvas: fabric.Canvas): void {
  const active = canvas.getActiveObject();
  if (!active || !(active.lockMovementX && active.lockMovementY)) return;
  const ctx = canvas.getContext();
  if (!ctx) return;

  active.setCoords();
  const b = active.getBoundingRect();
  const cx = b.left + b.width / 2;
  const cy = Math.max(22, b.top - 18);

  ctx.save();
  ctx.translate(cx, cy);

  // Soft shadow + white circular badge with vibrant orange ring
  ctx.shadowColor = 'rgba(0, 0, 0, 0.16)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f97316';
  ctx.stroke();

  // Crisp padlock shackle
  ctx.beginPath();
  ctx.arc(0, -2.5, 4.2, Math.PI, 0, false);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Padlock body
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.roundRect(-5.5, -2, 11, 8.5, 2.2);
  ctx.fill();

  // Keyhole dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 2.1, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function getLayerDisplayLabel(
  obj: WorkspaceFabricObject,
  isThai: boolean
): string {
  if (obj.qrObjectId === LIVE_QR_OBJECT_ID) {
    return isThai ? 'QR Code (สด)' : 'Live QR Code';
  }
  const type = obj.type?.toLowerCase() ?? '';
  if (type === 'i-text' || type === 'itext' || type === 'textbox' || type === 'text') {
    const raw = String((obj as fabric.IText).text ?? '').trim().replace(/\s+/g, ' ');
    if (raw) return raw.length > 22 ? `${raw.slice(0, 22)}…` : raw;
    return isThai ? 'ข้อความ' : 'Text';
  }
  if (obj.photoFrameEmpty) {
    return isThai ? 'กรอบรูป (ว่าง)' : 'Photo Frame (Empty)';
  }
  if (obj.photoSrc) {
    return isThai ? 'รูปภาพ' : 'Photo';
  }
  if (type === 'image') return isThai ? 'โลโก้ / รูปภาพ' : 'Logo / Image';
  if (type === 'rect') return isThai ? 'การ์ด / สี่เหลี่ยม' : 'Card / Rect';
  if (type === 'circle') return isThai ? 'วงกลม' : 'Circle';
  if (type === 'triangle') return isThai ? 'สามเหลี่ยม' : 'Triangle';
  if (type === 'polygon') return isThai ? 'รูปทรงหลายเหลี่ยม' : 'Polygon';
  if (type === 'line') return isThai ? 'เส้นคั่น' : 'Line';
  if (type === 'group' || type === 'path') {
    return isThai ? 'ไอคอน / สติกเกอร์' : 'Sticker / Icon';
  }
  return isThai ? 'องค์ประกอบ' : 'Element';
}

function attachCanvaRotateHandle(obj: fabric.FabricObject): void {
  const mtr = obj.controls?.mtr;
  if (!mtr) return;
  obj.controls = {
    ...obj.controls,
    mtr: new fabric.Control({
      x: 0,
      y: -0.5,
      offsetY: -32,
      actionHandler: mtr.actionHandler,
      cursorStyleHandler: mtr.cursorStyleHandler,
      actionName: 'rotate',
      sizeX: 28,
      sizeY: 28,
      touchSizeX: 36,
      touchSizeY: 36,
      render: renderCanvaRotateControl,
    }),
  };
}

export function DesignWorkspaceModal({
  isOpen,
  onClose,
  payload,
  activeType,
  onSelectType,
  formState,
  onFormChange,
  showPromptPay,
  isLoggedIn,
  onSaveToAccount,
  styleConfig,
  onStyleChange,
  onResetStyle,
  activeTemplateId,
  initialCanvasJson,
  onApplyQrTemplate,
}: DesignWorkspaceModalProps) {
  const t = useTranslations('workspace');
  const tLogos = useTranslations('studio.customize.logo');
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const isThai = locale === 'th';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const qrSyncTokenRef = useRef(0);
  const initialTemplateAppliedRef = useRef(false);

  const saveCanvasToSession = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || typeof window === 'undefined') return;
    try {
      canvas.discardActiveObject();
      const serialized = JSON.stringify(
        canvas.toObject([...SERIALIZED_CUSTOM_PROPS])
      );
      window.sessionStorage.setItem(CANVAS_RESTORE_KEY, serialized);
    } catch {
      // ignore serialization issues
    }
  }, []);

  const handleCloseWorkspace = useCallback(() => {
    saveCanvasToSession();
    onClose();
  }, [saveCanvasToSession, onClose]);

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    saveCanvasToSession();
    const params = new URLSearchParams(
      typeof window !== 'undefined' ? window.location.search : ''
    );
    params.set('canvas', '1');
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.replace(`${pathname}?${params.toString()}${hash}`, {
      locale: nextLocale,
    });
  };

  const [canvasReady, setCanvasReady] = useState(false);
  const [leftTab, setLeftTab] = useState<WorkspaceSidebarTab>('elements');
  const [elemFilter, setElemFilter] = useState<
    'all' | 'thai' | 'frames' | 'text' | 'shapes' | 'stickers' | 'logos'
  >('all');
  const [logoCat, setLogoCat] = useState<'all' | LogoCategoryId>('all');
  const [tplCat, setTplCat] = useState<ModularTemplateCategory>('all');
  const [showAllShapes, setShowAllShapes] = useState(false);
  const [showAllStickers, setShowAllStickers] = useState(false);
  const [showAllLogos, setShowAllLogos] = useState(false);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const [fontFilterLocalOnly, setFontFilterLocalOnly] = useState(false);
  const localScriptCode = resolveLocalScriptCode(showPromptPay, locale);
  const [qrDockTab, setQrDockTab] = useState<CustomizeTabKey | null>(null);
  const [mobileDockTab, setMobileDockTab] = useState<MobileDockTab | null>(null);
  const [activeModularTpl, setActiveModularTpl] =
    useState<ModularTemplateId>('qr-only');
  const [selectedProps, setSelectedProps] =
    useState<SelectedObjectProps | null>(null);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [activeExportFormat, setActiveExportFormat] =
    useState<ExportFormat>('png');
  const [exportResult, setExportResult] =
    useState<WorkspaceExportResult | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const photoCropTokenRef = useRef(0);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [isSavingQr, setIsSavingQr] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [cropModalData, setCropModalData] = useState<{
    photoSrc: string;
    initialState: PhotoFrameState;
  } | null>(null);

  // Phase 2: Undo/Redo history (max 30 states, QR-sync safe)
  const historyStackRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const isHistoryPausedRef = useRef(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Phase 2: Smart Snap Guides + Rotation Guide + Zoom/Pan + Clipboard
  const snapGuidesRef = useRef<ActiveSnapGuides>({
    vertical: [],
    horizontal: [],
  });
  const rotationGuideRef = useRef<ActiveRotationGuide | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isPanMode, setIsPanMode] = useState(false);
  const isPanModeRef = useRef(false);
  const spacePanRef = useRef(false);
  const panDragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const clipboardRef = useRef<fabric.FabricObject | null>(null);

  // Layers panel + drag-and-drop reorder + overlapping element cycling + Canva 3-dot / right-click context menu
  const [layersOpen, setLayersOpen] = useState(false);
  const [layersVersion, setLayersVersion] = useState(0);
  const [dragLayerIdx, setDragLayerIdx] = useState<number | null>(null);
  const [dragOverLayerIdx, setDragOverLayerIdx] = useState<number | null>(null);
  const [overlappingCount, setOverlappingCount] = useState(0);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    anchor: 'floating' | 'cursor';
  } | null>(null);
  const [hasClipboard, setHasClipboard] = useState(false);

  const bumpLayers = useCallback(() => {
    setLayersVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    isPanModeRef.current = isPanMode;
    const canvas = fabricRef.current;
    if (canvas) {
      canvas.defaultCursor = isPanMode ? 'grab' : 'default';
      canvas.selection = !isPanMode;
    }
  }, [isPanMode]);

  const updateHistoryFlags = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(
      historyIndexRef.current >= 0 &&
        historyIndexRef.current < historyStackRef.current.length - 1
    );
  }, []);

  const pushHistory = useCallback(
    (canvas: fabric.Canvas | null) => {
      if (!canvas || isHistoryPausedRef.current) return;
      try {
        const snapshot = JSON.stringify(
          canvas.toObject([...SERIALIZED_CUSTOM_PROPS])
        );
        const stack = historyStackRef.current;
        const idx = historyIndexRef.current;
        if (idx >= 0 && stack[idx] === snapshot) return;

        const nextStack = stack.slice(0, idx + 1);
        nextStack.push(snapshot);
        if (nextStack.length > 30) {
          nextStack.shift();
        }
        historyStackRef.current = nextStack;
        historyIndexRef.current = nextStack.length - 1;
        updateHistoryFlags();
      } catch {
        // ignore serialization error
      }
    },
    [updateHistoryFlags]
  );

  const restoreHistoryAt = useCallback(
    async (targetIdx: number) => {
      const canvas = fabricRef.current;
      const snapshot = historyStackRef.current[targetIdx];
      if (!canvas || !snapshot) return;

      isHistoryPausedRef.current = true;
      try {
        await canvas.loadFromJSON(JSON.parse(snapshot));
        canvas.getObjects().forEach((o) => attachCanvaRotateHandle(o));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        historyIndexRef.current = targetIdx;
        setSelectedProps(null);
        updateHistoryFlags();
      } finally {
        isHistoryPausedRef.current = false;
      }
    },
    [updateHistoryFlags]
  );

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    void restoreHistoryAt(historyIndexRef.current - 1);
  }, [restoreHistoryAt]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyStackRef.current.length - 1) return;
    void restoreHistoryAt(historyIndexRef.current + 1);
  }, [restoreHistoryAt]);

  const applyZoom = useCallback(
    (nextZoomRaw: number, point?: fabric.Point) => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const clamped = Math.max(0.25, Math.min(3, nextZoomRaw));
      const targetPt =
        point ?? new fabric.Point(canvas.getWidth() / 2, canvas.getHeight() / 2);
      canvas.zoomToPoint(targetPt, clamped);
      canvas.requestRenderAll();
      setZoomPercent(Math.round(clamped * 100));
    },
    []
  );

  const handleResetZoom = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.requestRenderAll();
    setZoomPercent(100);
  }, []);

  const handleFitToScreen = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objects = canvas.getObjects();
    if (objects.length === 0) {
      handleResetZoom();
      return;
    }

    // Measure scene bounds at identity transform
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const obj of objects) {
      obj.setCoords();
      const r = obj.getBoundingRect();
      minX = Math.min(minX, r.left);
      minY = Math.min(minY, r.top);
      maxX = Math.max(maxX, r.left + r.width);
      maxY = Math.max(maxY, r.top + r.height);
    }
    if (!Number.isFinite(minX) || !Number.isFinite(minY)) return;

    const contentW = Math.max(40, maxX - minX);
    const contentH = Math.max(40, maxY - minY);
    const pad = 56;
    const availW = Math.max(120, canvas.getWidth() - pad * 2);
    const availH = Math.max(120, canvas.getHeight() - pad * 2);
    const fitZoom = Math.max(
      0.25,
      Math.min(2, Math.min(availW / contentW, availH / contentH))
    );

    const cx = minX + contentW / 2;
    const cy = minY + contentH / 2;
    const panX = canvas.getWidth() / 2 - cx * fitZoom;
    const panY = canvas.getHeight() / 2 - cy * fitZoom;

    canvas.setViewportTransform([fitZoom, 0, 0, fitZoom, panX, panY]);
    canvas.requestRenderAll();
    setZoomPercent(Math.round(fitZoom * 100));
  }, [handleResetZoom]);

  // Revoke previous Blob URL on change or unmount
  useEffect(() => {
    return () => {
      if (exportResult?.blobUrl) {
        URL.revokeObjectURL(exportResult.blobUrl);
      }
    };
  }, [exportResult]);

  // Close export dropdown on outside click
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [exportMenuOpen]);

  // Lock body scroll while workspace is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const syncSelectionState = useCallback((canvas: fabric.Canvas | null) => {
    if (!canvas) {
      setSelectedProps(null);
      setOverlappingCount(0);
      return;
    }
    const active = canvas.getActiveObject();
    if (!active) {
      setSelectedProps(null);
      setOverlappingCount(0);
      return;
    }
    const props = extractObjectProps(active);
    setSelectedProps(props);

    // Count overlapping elements at active object's bounds so user can cycle to items underneath
    active.setCoords();
    const ab = active.getBoundingRect();
    const overlapping = canvas.getObjects().filter((o) => {
      if (!o.visible) return false;
      o.setCoords();
      const ob = o.getBoundingRect();
      return !(
        ob.left + ob.width < ab.left ||
        ob.left > ab.left + ab.width ||
        ob.top + ob.height < ab.top ||
        ob.top > ab.top + ab.height
      );
    });
    setOverlappingCount(overlapping.length);
    setLayersVersion((v) => v + 1);

    if (!props.isQr) {
      setLeftTab('properties');
    }
  }, []);

  const handleSelectBehind = useCallback(() => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;

    active.setCoords();
    const ab = active.getBoundingRect();
    // Order top-to-bottom so each tap digs one layer deeper under the current object
    const overlapping = canvas
      .getObjects()
      .filter((o) => {
        if (!o.visible) return false;
        o.setCoords();
        const ob = o.getBoundingRect();
        return !(
          ob.left + ob.width < ab.left ||
          ob.left > ab.left + ab.width ||
          ob.top + ob.height < ab.top ||
          ob.top > ab.top + ab.height
        );
      })
      .reverse();

    if (overlapping.length <= 1) return;
    const idx = overlapping.indexOf(active);
    const nextObj = overlapping[(idx + 1) % overlapping.length];
    if (!nextObj) return;
    canvas.setActiveObject(nextObj);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
  }, [syncSelectionState]);

  const handleOpenEditFromSelection = useCallback(() => {
    if (!selectedProps) return;
    if (selectedProps.isQr) {
      setMobileDockTab('qr');
      setQrDockTab((prev) => prev ?? 'colors');
    } else {
      setLeftTab('properties');
      setMobileDockTab('properties');
    }
  }, [selectedProps]);

  // Initialize Fabric.js open freeform canvas (React Strict Mode safe)
  useEffect(() => {
    if (!isOpen) return;
    const canvasEl = canvasElRef.current;
    const containerEl = containerRef.current;
    if (!canvasEl || !containerEl) return;

    let disposed = false;
    initialTemplateAppliedRef.current = false;

    const initW = Math.max(300, containerEl.clientWidth);
    const initH = Math.max(320, containerEl.clientHeight);

    const canvas = new fabric.Canvas(canvasEl, {
      width: initW,
      height: initH,
      backgroundColor: '',
      preserveObjectStacking: true,
      fireRightClick: true,
      stopContextMenu: true,
      selectionColor: 'rgba(249, 115, 22, 0.12)',
      selectionBorderColor: '#f97316',
      selectionLineWidth: 1.5,
    });

    // Global crisp orange selection handles
    fabric.InteractiveFabricObject.ownDefaults = {
      ...fabric.InteractiveFabricObject.ownDefaults,
      cornerColor: '#ffffff',
      cornerStrokeColor: '#f97316',
      cornerSize: 10,
      cornerStyle: 'circle',
      transparentCorners: false,
      borderColor: '#f97316',
      borderScaleFactor: 1.5,
    };

    fabricRef.current = canvas;

    const handleSelection = () => syncSelectionState(canvas);
    const handleClear = () => {
      snapGuidesRef.current = { vertical: [], horizontal: [] };
      rotationGuideRef.current = null;
      setSelectedProps(null);
      setContextMenu(null);
    };
    const handleObjectAdded = (e: { target?: fabric.FabricObject }) => {
      if (e.target) attachCanvaRotateHandle(e.target);
      bumpLayers();
    };
    const handleObjectRemoved = () => {
      bumpLayers();
    };

    // Smart Snap Guides while moving objects
    const handleObjectMoving = (e: { target?: fabric.FabricObject }) => {
      if (!e.target) return;
      snapGuidesRef.current = computeAndApplySnapGuides(canvas, e.target);
    };

    // Smart Rotation Snap (0°/45°/90°/...) + Live Degree Badge while rotating
    const handleObjectRotating = (e: { target?: fabric.FabricObject }) => {
      if (!e.target) return;
      rotationGuideRef.current = computeAndApplyRotationSnap(e.target);
    };

    const handleAfterRender = () => {
      drawSnapGuidesOverlay(canvas, snapGuidesRef.current);
      drawRotationGuideOverlay(canvas, rotationGuideRef.current);
      drawLockedBadgeOverlay(canvas);
    };

    // Desktop mouse wheel zoom toward cursor (25% – 300%)
    const handleMouseWheel = (opt: fabric.TPointerEventInfo<WheelEvent>) => {
      const ev = opt.e;
      ev.preventDefault();
      ev.stopPropagation();
      const delta = ev.deltaY;
      const nextZoom = Math.max(
        0.25,
        Math.min(3, canvas.getZoom() * Math.pow(0.999, delta))
      );
      canvas.zoomToPoint(new fabric.Point(ev.offsetX, ev.offsetY), nextZoom);
      canvas.requestRenderAll();
      setZoomPercent(Math.round(nextZoom * 100));
    };

    // Desktop Pan (Spacebar + Drag OR Hand/Pan tool) + Right-Click Context Menu on selected/hovered element
    const handleMouseDown = (opt: fabric.TPointerEventInfo) => {
      const ev = opt.e as MouseEvent;
      if (ev.button === 2) {
        const targetObj = opt.target ?? canvas.getActiveObject();
        if (!targetObj) {
          setContextMenu(null);
          return;
        }
        if (opt.target && canvas.getActiveObject() !== opt.target) {
          canvas.setActiveObject(opt.target);
          canvas.requestRenderAll();
          syncSelectionState(canvas);
        }
        const rect = containerEl.getBoundingClientRect();
        const menuW = 216;
        const menuH = 320;
        const x = Math.max(
          8,
          Math.min(ev.clientX - rect.left, rect.width - menuW - 8)
        );
        const y = Math.max(
          8,
          Math.min(ev.clientY - rect.top, rect.height - menuH - 8)
        );
        setContextMenu({ x, y, anchor: 'cursor' });
        return;
      }

      setContextMenu(null);

      if (isPanModeRef.current || spacePanRef.current) {
        panDragRef.current = {
          active: true,
          lastX: ev.clientX ?? 0,
          lastY: ev.clientY ?? 0,
        };
        canvas.selection = false;
        canvas.defaultCursor = 'grabbing';
      }
    };

    const handleMouseMove = (opt: fabric.TPointerEventInfo) => {
      if (!panDragRef.current.active) return;
      const ev = opt.e as MouseEvent;
      const dx = (ev.clientX ?? 0) - panDragRef.current.lastX;
      const dy = (ev.clientY ?? 0) - panDragRef.current.lastY;
      panDragRef.current.lastX = ev.clientX ?? 0;
      panDragRef.current.lastY = ev.clientY ?? 0;

      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] += dx;
        vpt[5] += dy;
        canvas.requestRenderAll();
      }
    };

    const handleMouseUp = () => {
      if (panDragRef.current.active) {
        panDragRef.current.active = false;
        canvas.selection = !(isPanModeRef.current || spacePanRef.current);
        canvas.defaultCursor =
          isPanModeRef.current || spacePanRef.current ? 'grab' : 'default';
      }
      if (
        snapGuidesRef.current.vertical.length > 0 ||
        snapGuidesRef.current.horizontal.length > 0 ||
        rotationGuideRef.current !== null
      ) {
        snapGuidesRef.current = { vertical: [], horizontal: [] };
        rotationGuideRef.current = null;
        canvas.requestRenderAll();
      }
    };

    const handleTextChanged = () => {
      pushHistory(canvas);
    };

    const handleObjectModified = async (e: {
      target?: fabric.FabricObject;
    }) => {
      snapGuidesRef.current = { vertical: [], horizontal: [] };
      rotationGuideRef.current = null;
      syncSelectionState(canvas);
      const dragged = e.target as WorkspaceFabricObject | undefined;
      if (
        !dragged ||
        !dragged.photoSrc ||
        dragged.photoFrameEmpty ||
        dragged.qrObjectId === LIVE_QR_OBJECT_ID
      ) {
        pushHistory(canvas);
        return;
      }

      // Canva-style Drag & Drop: if dragged photo's center lands inside an empty Photo Frame, snap & clip into it!
      const center = dragged.getCenterPoint();
      const emptyFrames = (canvas.getObjects() as WorkspaceFabricObject[]).filter(
        (o) => o !== dragged && o.photoFrameEmpty
      );
      const targetFrame = emptyFrames.find((frame) => {
        frame.setCoords();
        const r = frame.getBoundingRect();
        return (
          center.x >= r.left &&
          center.x <= r.left + r.width &&
          center.y >= r.top &&
          center.y <= r.top + r.height
        );
      });
      if (!targetFrame) {
        pushHistory(canvas);
        return;
      }

      const shape = targetFrame.photoCrop?.shape ?? 'circle';
      const nextCrop: PhotoFrameState = {
        shape,
        aspect: 'auto',
        zoom: 1,
        panX: 0,
        panY: 0,
      };
      try {
        const rendered = await renderCroppedPhotoDataUrl(
          dragged.photoSrc,
          nextCrop
        );
        const newImg = (await fabric.FabricImage.fromURL(rendered, {
          crossOrigin: 'anonymous',
        })) as WorkspaceFabricObject;

        const targetVisualW =
          (targetFrame.width || 160) * (targetFrame.scaleX || 1);
        const nextScale = targetVisualW / (newImg.width || 400);

        newImg.photoSrc = dragged.photoSrc;
        newImg.photoFrameEmpty = false;
        newImg.photoCrop = nextCrop;
        newImg.set({
          left: targetFrame.left,
          top: targetFrame.top,
          scaleX: nextScale,
          scaleY: nextScale,
          angle: targetFrame.angle ?? 0,
          originX: 'center',
          originY: 'center',
        });

        const frameIdx = canvas.getObjects().indexOf(targetFrame);
        canvas.remove(dragged);
        canvas.remove(targetFrame);
        if (frameIdx >= 0) {
          canvas.insertAt(Math.min(frameIdx, canvas.getObjects().length), newImg);
        } else {
          canvas.add(newImg);
        }
        canvas.setActiveObject(newImg);
        canvas.requestRenderAll();
        syncSelectionState(canvas);
        pushHistory(canvas);
      } catch (err) {
        console.error('Snap photo to frame failed:', err);
      }
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', handleClear);
    canvas.on('object:moving', handleObjectMoving);
    canvas.on('object:rotating', handleObjectRotating);
    canvas.on('after:render', handleAfterRender);
    canvas.on('mouse:wheel', handleMouseWheel);
    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);
    canvas.on('text:changed', handleTextChanged);
    canvas.on('object:modified', handleObjectModified);
    canvas.on('object:added', handleObjectAdded);
    canvas.on('object:removed', handleObjectRemoved);

    // Mobile Two-Finger Pinch-to-Zoom & Pan (never conflicts with single-finger object drag!)
    let pinchLastDist = 0;
    let pinchLastMid = { x: 0, y: 0 };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      pinchLastDist = Math.hypot(
        t2.clientX - t1.clientX,
        t2.clientY - t1.clientY
      );
      pinchLastMid = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || pinchLastDist <= 0) return;
      e.preventDefault();
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(
        t2.clientX - t1.clientX,
        t2.clientY - t1.clientY
      );
      const mid = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };

      const rect = containerEl.getBoundingClientRect();
      const scaleFactor = dist / pinchLastDist;
      const nextZoom = Math.max(0.25, Math.min(3, canvas.getZoom() * scaleFactor));
      canvas.zoomToPoint(
        new fabric.Point(mid.x - rect.left, mid.y - rect.top),
        nextZoom
      );

      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] += mid.x - pinchLastMid.x;
        vpt[5] += mid.y - pinchLastMid.y;
      }
      canvas.requestRenderAll();
      setZoomPercent(Math.round(nextZoom * 100));

      pinchLastDist = dist;
      pinchLastMid = mid;
    };

    const handleTouchEnd = () => {
      pinchLastDist = 0;
    };

    containerEl.addEventListener('touchstart', handleTouchStart, {
      passive: true,
    });
    containerEl.addEventListener('touchmove', handleTouchMove, {
      passive: false,
    });
    containerEl.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Responsive ResizeObserver so open canvas always fills center viewport
    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(280, Math.floor(entry.contentRect.width));
      const nextH = Math.max(280, Math.floor(entry.contentRect.height));
      if (canvas.getWidth() !== nextW || canvas.getHeight() !== nextH) {
        canvas.setDimensions({ width: nextW, height: nextH });
        canvas.requestRenderAll();
      }
    });
    resizeObserver.observe(containerEl);

    // Pro Desktop Keyboard Shortcuts (disabled while typing inside inputs or IText)
    const isTypingTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return true;
      }
      const active = canvas.getActiveObject() as
        | (WorkspaceFabricObject & { isEditing?: boolean })
        | undefined;
      return Boolean(active?.isEditing);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      // Spacebar hold -> Pan mode
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spacePanRef.current = true;
        canvas.selection = false;
        canvas.defaultCursor = 'grab';
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const keyLower = e.key.toLowerCase();

      // Undo / Redo
      if (mod && keyLower === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && keyLower === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      const active = canvas.getActiveObject() as
        | WorkspaceFabricObject
        | undefined;

      // Copy / Paste / Duplicate (protects live-qr-object from duplication)
      if (mod && keyLower === 'c' && active) {
        if (active.qrObjectId === LIVE_QR_OBJECT_ID) return;
        e.preventDefault();
        void active.clone([...SERIALIZED_CUSTOM_PROPS]).then((cloned) => {
          clipboardRef.current = cloned;
          setHasClipboard(true);
        });
        return;
      }
      if (mod && keyLower === 'v' && clipboardRef.current) {
        e.preventDefault();
        void clipboardRef.current
          .clone([...SERIALIZED_CUSTOM_PROPS])
          .then((cloned) => {
            cloned.set({
              left: (cloned.left ?? canvas.getWidth() / 2) + 20,
              top: (cloned.top ?? canvas.getHeight() / 2) + 20,
            });
            canvas.add(cloned);
            canvas.setActiveObject(cloned);
            canvas.requestRenderAll();
            syncSelectionState(canvas);
            pushHistory(canvas);
          });
        return;
      }
      if (mod && keyLower === 'd' && active) {
        e.preventDefault();
        if (active.qrObjectId === LIVE_QR_OBJECT_ID) return;
        void active.clone([...SERIALIZED_CUSTOM_PROPS]).then((cloned) => {
          cloned.set({
            left: (active.left ?? 0) + 20,
            top: (active.top ?? 0) + 20,
          });
          canvas.add(cloned);
          canvas.setActiveObject(cloned);
          canvas.requestRenderAll();
          syncSelectionState(canvas);
          pushHistory(canvas);
        });
        return;
      }

      // Arrow Keys: Nudge 1px (Shift + Arrow: 10px)
      if (
        active &&
        !active.lockMovementX &&
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight')
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowUp') active.set('top', (active.top ?? 0) - step);
        if (e.key === 'ArrowDown') active.set('top', (active.top ?? 0) + step);
        if (e.key === 'ArrowLeft')
          active.set('left', (active.left ?? 0) - step);
        if (e.key === 'ArrowRight')
          active.set('left', (active.left ?? 0) + step);
        active.setCoords();
        canvas.requestRenderAll();
        pushHistory(canvas);
        return;
      }

      // Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!active || active.qrObjectId === LIVE_QR_OBJECT_ID) return;
        if (active.lockMovementX && active.lockMovementY) return;
        e.preventDefault();
        canvas.remove(active);
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        setSelectedProps(null);
        pushHistory(canvas);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePanRef.current = false;
        panDragRef.current.active = false;
        canvas.selection = !isPanModeRef.current;
        canvas.defaultCursor = isPanModeRef.current ? 'grab' : 'default';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    ensureWorkspaceFontsLoaded().then(async () => {
      if (disposed) return;
      const savedJson =
        typeof window !== 'undefined'
          ? window.sessionStorage.getItem(CANVAS_RESTORE_KEY)
          : null;
      if (savedJson) {
        window.sessionStorage.removeItem(CANVAS_RESTORE_KEY);
        isHistoryPausedRef.current = true;
        try {
          await canvas.loadFromJSON(JSON.parse(savedJson));
          canvas.getObjects().forEach((o) => attachCanvaRotateHandle(o));
          initialTemplateAppliedRef.current = true;
          canvas.requestRenderAll();
        } catch {
          // ignore corrupted restore payload
        } finally {
          isHistoryPausedRef.current = false;
        }
        pushHistory(canvas);
      }
      if (!disposed) {
        setCanvasReady(true);
      }
    });

    return () => {
      disposed = true;
      setCanvasReady(false);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      containerEl.removeEventListener('touchstart', handleTouchStart);
      containerEl.removeEventListener('touchmove', handleTouchMove);
      containerEl.removeEventListener('touchend', handleTouchEnd);
      resizeObserver.disconnect();
      canvas.off('selection:created', handleSelection);
      canvas.off('selection:updated', handleSelection);
      canvas.off('selection:cleared', handleClear);
      canvas.off('object:moving', handleObjectMoving);
      canvas.off('object:rotating', handleObjectRotating);
      canvas.off('after:render', handleAfterRender);
      canvas.off('mouse:wheel', handleMouseWheel);
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:up', handleMouseUp);
      canvas.off('text:changed', handleTextChanged);
      canvas.off('object:modified', handleObjectModified);
      canvas.off('object:added', handleObjectAdded);
      canvas.off('object:removed', handleObjectRemoved);
      canvas.dispose();
      fabricRef.current = null;
      historyStackRef.current = [];
      historyIndexRef.current = -1;
    };
  }, [isOpen, syncSelectionState, pushHistory, handleUndo, handleRedo, bumpLayers]);

  // Real-Time Live QR Sync: updates `live-qr-object` whenever payload or styleConfig changes
  // strictly preserving its left, top, scaleX, scaleY, angle, and z-index!
  useEffect(() => {
    if (!isOpen || !canvasReady) return;
    const canvas = fabricRef.current;
    if (!canvas) return;

    const token = ++qrSyncTokenRef.current;

    (async () => {
      try {
        // Strip baked-in outer frame when a modular Canvas template card is active
        // so Canvas NEVER draws a double frame around the live QR!
        const hasTemplateCard =
          activeTemplateId !== null || activeModularTpl !== 'qr-only';
        const qrRenderStyle: QrStyleConfig = hasTemplateCard
          ? { ...styleConfig, frameStyle: 'none' }
          : styleConfig;
        const dataUrl = await renderQrToDataUrl(payload, qrRenderStyle, 1024);
        if (token !== qrSyncTokenRef.current || !fabricRef.current) return;

        const img = (await fabric.FabricImage.fromURL(dataUrl, {
          crossOrigin: 'anonymous',
        })) as WorkspaceFabricObject;
        if (token !== qrSyncTokenRef.current || !fabricRef.current) return;

        img.qrObjectId = LIVE_QR_OBJECT_ID;

        const objs = canvas.getObjects() as WorkspaceFabricObject[];
        const existingIdx = objs.findIndex(
          (o) => o.qrObjectId === LIVE_QR_OBJECT_ID
        );
        const existing = existingIdx >= 0 ? objs[existingIdx] : null;
        const wasSelected = canvas.getActiveObject() === existing;

        if (existing) {
          // Pause history so silent live QR style/data updates never pollute Undo/Redo
          isHistoryPausedRef.current = true;
          try {
            // Preserve exact position, visual size, angle, lock state, and z-order
            const prevVisualW =
              (existing.width || 1024) * (existing.scaleX || 1);
            const nextScale = prevVisualW / (img.width || 1024);

            img.set({
              left: existing.left,
              top: existing.top,
              scaleX: nextScale,
              scaleY: nextScale,
              angle: existing.angle ?? 0,
              originX: existing.originX ?? 'center',
              originY: existing.originY ?? 'center',
              lockMovementX: existing.lockMovementX,
              lockMovementY: existing.lockMovementY,
              lockScalingX: existing.lockScalingX,
              lockScalingY: existing.lockScalingY,
              lockRotation: existing.lockRotation,
              hasControls: existing.hasControls,
            });

            canvas.remove(existing);
            canvas.insertAt(existingIdx, img);
            if (wasSelected) {
              canvas.setActiveObject(img);
            }
            canvas.requestRenderAll();
          } finally {
            isHistoryPausedRef.current = false;
          }
        } else {
          // First mount: center the live QR on the open canvas
          isHistoryPausedRef.current = true;
          try {
            const cx = canvas.getWidth() / 2;
            const cy = canvas.getHeight() / 2;
            const targetVisual = Math.min(230, canvas.getWidth() * 0.56);
            const scale = targetVisual / (img.width || 1024);

            img.set({
              left: cx,
              top: cy,
              scaleX: scale,
              scaleY: scale,
              originX: 'center',
              originY: 'center',
            });

            canvas.add(img);
            canvas.requestRenderAll();

            // If restoring a saved Canvas design from Dashboard Vault, load every saved layer verbatim
            // and seamlessly replace the live-qr-object with the freshly generated live QR image!
            if (!initialTemplateAppliedRef.current) {
              initialTemplateAppliedRef.current = true;
              if (initialCanvasJson) {
                try {
                  await ensureWorkspaceFontsLoaded();
                  const parsed = JSON.parse(initialCanvasJson);
                  await canvas.loadFromJSON(parsed);
                  const restoredObjects =
                    canvas.getObjects() as WorkspaceFabricObject[];
                  const placeholderQrIdx = restoredObjects.findIndex(
                    (o) => o.qrObjectId === LIVE_QR_OBJECT_ID
                  );
                  if (placeholderQrIdx !== -1) {
                    const oldQr = restoredObjects[placeholderQrIdx];
                    const oldW = oldQr.getScaledWidth();
                    const nextScale = oldW / (img.width || 1024);
                    img.set({
                      left: oldQr.left,
                      top: oldQr.top,
                      scaleX: nextScale,
                      scaleY: nextScale,
                      angle: oldQr.angle ?? 0,
                      originX: oldQr.originX ?? 'center',
                      originY: oldQr.originY ?? 'center',
                    });
                    canvas.remove(oldQr);
                    canvas.insertAt(placeholderQrIdx, img);
                  } else {
                    canvas.add(img);
                  }
                  canvas.requestRenderAll();
                } catch {
                  // Fallback to template if saved JSON is corrupted
                  const matched = findUnifiedTemplate(activeTemplateId);
                  if (matched) {
                    setActiveModularTpl(matched.modularId ?? 'minimal-card');
                    await applyUnifiedTemplateToCanvas(canvas, matched, isThai);
                  }
                }
              } else {
                const matched = findUnifiedTemplate(activeTemplateId);
                if (matched) {
                  setActiveModularTpl(matched.modularId ?? 'minimal-card');
                  await applyUnifiedTemplateToCanvas(canvas, matched, isThai);
                } else {
                  const mapped = mapStudioTemplateToModular(activeTemplateId);
                  if (mapped) {
                    setActiveModularTpl(mapped);
                    await applyModularTemplate(canvas, mapped, isThai);
                  } else {
                    setActiveModularTpl('qr-only');
                  }
                }
              }
            }
          } finally {
            isHistoryPausedRef.current = false;
          }
          // Record the clean initial baseline state for Undo
          pushHistory(canvas);
        }
      } catch (err) {
        console.error('Live QR sync failed:', err);
      }
    })();
  }, [
    isOpen,
    canvasReady,
    payload,
    styleConfig,
    activeTemplateId,
    initialCanvasJson,
    activeModularTpl,
    isThai,
    pushHistory,
  ]);

  // =========================================================================
  // Creative Element Spawners (Real-world neutral Black / White defaults)
  // =========================================================================
  const buildRegularPolygon = (sides: number, radius: number) => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < sides; i += 1) {
      const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
      pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
    }
    return pts;
  };

  const addShape = (
    kind:
      | 'card'
      | 'square'
      | 'border'
      | 'dashedCard'
      | 'circle'
      | 'ring'
      | 'pill'
      | 'triangle'
      | 'diamond'
      | 'pentagon'
      | 'hexagon'
      | 'star'
      | 'divider'
      | 'dashedLine'
  ) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const cx = canvas.getWidth() / 2;
    const cy = canvas.getHeight() / 2;

    let obj: fabric.FabricObject;
    if (kind === 'card') {
      obj = new fabric.Rect({
        left: cx,
        top: cy,
        width: 300,
        height: 360,
        rx: 24,
        ry: 24,
        fill: '#ffffff',
        stroke: '#e4e4e7',
        strokeWidth: 2,
        originX: 'center',
        originY: 'center',
        shadow: new fabric.Shadow({
          color: 'rgba(0,0,0,0.08)',
          blur: 20,
          offsetX: 0,
          offsetY: 8,
        }),
      });
      canvas.add(obj);
      canvas.sendObjectToBack(obj);
    } else if (kind === 'square') {
      obj = new fabric.Rect({
        left: cx,
        top: cy - 110,
        width: 120,
        height: 120,
        rx: 8,
        ry: 8,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'border') {
      obj = new fabric.Rect({
        left: cx,
        top: cy,
        width: 280,
        height: 280,
        rx: 24,
        ry: 24,
        fill: 'transparent',
        stroke: '#18181b',
        strokeWidth: 3,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'dashedCard') {
      obj = new fabric.Rect({
        left: cx,
        top: cy,
        width: 300,
        height: 360,
        rx: 24,
        ry: 24,
        fill: '#ffffff',
        stroke: '#18181b',
        strokeWidth: 2,
        strokeDashArray: [8, 6],
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
      canvas.sendObjectToBack(obj);
    } else if (kind === 'circle') {
      obj = new fabric.Circle({
        left: cx,
        top: cy - 110,
        radius: 56,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'ring') {
      obj = new fabric.Circle({
        left: cx,
        top: cy - 110,
        radius: 62,
        fill: 'transparent',
        stroke: '#18181b',
        strokeWidth: 4,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'pill') {
      obj = new fabric.Rect({
        left: cx,
        top: cy - 135,
        width: 190,
        height: 42,
        rx: 21,
        ry: 21,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'triangle') {
      obj = new fabric.Triangle({
        left: cx,
        top: cy - 115,
        width: 96,
        height: 86,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'diamond') {
      obj = new fabric.Polygon(
        [
          { x: 0, y: -56 },
          { x: 56, y: 0 },
          { x: 0, y: 56 },
          { x: -56, y: 0 },
        ],
        {
          left: cx,
          top: cy - 115,
          fill: '#18181b',
          stroke: '#18181b',
          strokeWidth: 0,
          originX: 'center',
          originY: 'center',
        }
      );
      canvas.add(obj);
    } else if (kind === 'pentagon') {
      obj = new fabric.Polygon(buildRegularPolygon(5, 52), {
        left: cx,
        top: cy - 115,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'hexagon') {
      obj = new fabric.Polygon(buildRegularPolygon(6, 54), {
        left: cx,
        top: cy - 115,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'star') {
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? 50 : 22;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      obj = new fabric.Polygon(pts, {
        left: cx,
        top: cy - 115,
        fill: '#18181b',
        stroke: '#18181b',
        strokeWidth: 0,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else if (kind === 'dashedLine') {
      obj = new fabric.Line([-105, 0, 105, 0], {
        left: cx,
        top: cy + 125,
        stroke: '#18181b',
        strokeWidth: 3,
        strokeDashArray: [8, 6],
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    } else {
      obj = new fabric.Line([-105, 0, 105, 0], {
        left: cx,
        top: cy + 125,
        stroke: '#18181b',
        strokeWidth: 3,
        strokeLineCap: 'round',
        originX: 'center',
        originY: 'center',
      });
      canvas.add(obj);
    }

    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const addTextPreset = async (preset: 'heading' | 'subheading' | 'body') => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    await ensureWorkspaceFontsLoaded();

    const cx = canvas.getWidth() / 2;
    const cy = canvas.getHeight() / 2;

    const config =
      preset === 'heading'
        ? {
            text: isThai ? 'หัวข้อใหญ่' : 'Add Heading',
            fontFamily: 'Prompt',
            fontSize: 30,
            fontWeight: '700',
            fill: '#18181b',
            offsetY: -145,
          }
        : preset === 'subheading'
          ? {
              text: isThai ? 'หัวข้อรอง' : 'Add Subheading',
              fontFamily: 'Prompt',
              fontSize: 20,
              fontWeight: '600',
              fill: '#3f3f46',
              offsetY: 135,
            }
          : {
              text: isThai ? 'เพิ่มรายละเอียดข้อความ' : 'Add body text here',
              fontFamily: 'Sarabun',
              fontSize: 15,
              fontWeight: '400',
              fill: '#52525b',
              offsetY: 165,
            };

    const textObj = new fabric.IText(config.text, {
      left: cx,
      top: cy + config.offsetY,
      fontFamily: config.fontFamily,
      fontSize: config.fontSize,
      fontWeight: config.fontWeight,
      fill: config.fill,
      textAlign: 'center',
      originX: 'center',
      originY: 'center',
    });

    canvas.add(textObj);
    canvas.setActiveObject(textObj);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const addSticker = async (id: StickerIconId) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const sticker = await spawnSvgSticker(id);
    if (!sticker) return;
    sticker.set({
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2 - 125,
    });
    canvas.add(sticker);
    canvas.setActiveObject(sticker);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const addThaiImageOrnament = async (orn: ThaiImageOrnamentDef) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    try {
      const img = await fabric.FabricImage.fromURL(orn.src, {
        crossOrigin: 'anonymous',
      });
      const baseW = img.width || 240;
      const scale = orn.defaultWidth / baseW;
      img.set({
        left: canvas.getWidth() / 2,
        top: canvas.getHeight() / 2 - 60,
        scaleX: scale,
        scaleY: scale,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.requestRenderAll();
      syncSelectionState(canvas);
      pushHistory(canvas);
    } catch {
      // Ignore network load error
    }
  };

  const addBuiltInLogo = async (logoId: BuiltInLogoId) => {
    const canvas = fabricRef.current;
    const dataUrl = PRESET_LOGO_DATA_URLS[logoId];
    if (!canvas || !dataUrl) return;
    const img = await fabric.FabricImage.fromURL(dataUrl, {
      crossOrigin: 'anonymous',
    });
    const targetSize = 72;
    const scale = targetSize / Math.max(img.width || 72, img.height || 72);
    img.set({
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2 - 135,
      scaleX: scale,
      scaleY: scale,
      originX: 'center',
      originY: 'center',
    });
    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const addPhotoFrame = async (shape: Exclude<PhotoFrameShape, 'none'>) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const placeholderUrl = renderEmptyPhotoFrameDataUrl(shape, 420);
    if (!placeholderUrl) return;

    const img = (await fabric.FabricImage.fromURL(placeholderUrl, {
      crossOrigin: 'anonymous',
    })) as WorkspaceFabricObject;

    const targetSize = 160;
    const scale = targetSize / Math.max(img.width || 420, img.height || 420);
    img.photoFrameEmpty = true;
    img.photoCrop = {
      shape,
      aspect: 'auto',
      zoom: 1,
      panX: 0,
      panY: 0,
    };
    img.set({
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2 - 115,
      scaleX: scale,
      scaleY: scale,
      originX: 'center',
      originY: 'center',
    });

    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const replaceObjectWithRenderedPhoto = async (
    targetObj: WorkspaceFabricObject,
    sourceDataUrl: string,
    nextCrop: PhotoFrameState
  ) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const token = ++photoCropTokenRef.current;

    const renderedUrl = await renderCroppedPhotoDataUrl(sourceDataUrl, nextCrop);
    if (token !== photoCropTokenRef.current || !fabricRef.current) return;

    const newImg = (await fabric.FabricImage.fromURL(renderedUrl, {
      crossOrigin: 'anonymous',
    })) as WorkspaceFabricObject;
    if (token !== photoCropTokenRef.current || !fabricRef.current) return;

    const prevVisualW =
      (targetObj.width || 160) * (targetObj.scaleX || 1);
    const prevVisualH =
      (targetObj.height || 160) * (targetObj.scaleY || 1);
    const targetVisualMax = Math.max(prevVisualW, prevVisualH);
    const nextScale =
      targetVisualMax / Math.max(newImg.width || 400, newImg.height || 400);

    newImg.photoSrc = sourceDataUrl;
    newImg.photoFrameEmpty = false;
    newImg.photoCrop = { ...nextCrop };
    newImg.set({
      left: targetObj.left,
      top: targetObj.top,
      scaleX: nextScale,
      scaleY: nextScale,
      angle: targetObj.angle ?? 0,
      opacity: targetObj.opacity ?? 1,
      originX: 'center',
      originY: 'center',
    });

    const idx = canvas.getObjects().indexOf(targetObj);
    canvas.remove(targetObj);
    if (idx >= 0) {
      canvas.insertAt(idx, newImg);
    } else {
      canvas.add(newImg);
    }
    canvas.setActiveObject(newImg);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const updateActivePhotoCrop = async (patch: Partial<PhotoFrameState>) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!canvas || !active) return;

    const currentCrop: PhotoFrameState = {
      ...DEFAULT_PHOTO_FRAME_STATE,
      ...(active.photoCrop ?? {}),
      ...patch,
    };

    // If it's an empty photo frame and user switched its shape
    if (active.photoFrameEmpty && currentCrop.shape !== 'none') {
      const placeholderUrl = renderEmptyPhotoFrameDataUrl(
        currentCrop.shape,
        420
      );
      if (!placeholderUrl) return;
      const newImg = (await fabric.FabricImage.fromURL(placeholderUrl, {
        crossOrigin: 'anonymous',
      })) as WorkspaceFabricObject;
      const prevVisualMax = Math.max(
        (active.width || 160) * (active.scaleX || 1),
        (active.height || 160) * (active.scaleY || 1)
      );
      const nextScale =
        prevVisualMax / Math.max(newImg.width || 420, newImg.height || 420);
      newImg.photoFrameEmpty = true;
      newImg.photoCrop = currentCrop;
      newImg.set({
        left: active.left,
        top: active.top,
        scaleX: nextScale,
        scaleY: nextScale,
        angle: active.angle ?? 0,
        opacity: active.opacity ?? 1,
        originX: 'center',
        originY: 'center',
      });
      const idx = canvas.getObjects().indexOf(active);
      canvas.remove(active);
      if (idx >= 0) canvas.insertAt(idx, newImg);
      else canvas.add(newImg);
      canvas.setActiveObject(newImg);
      canvas.requestRenderAll();
      syncSelectionState(canvas);
      return;
    }

    if (!active.photoSrc) return;
    await replaceObjectWithRenderedPhoto(active, active.photoSrc, currentCrop);
  };

  const handleOpenCropModal = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!active?.photoSrc) return;
    setCropModalData({
      photoSrc: active.photoSrc,
      initialState: {
        ...DEFAULT_PHOTO_FRAME_STATE,
        ...(active.photoCrop ?? {}),
      },
    });
  };

  const handleApplyCropModal = async (
    nextState: PhotoFrameState,
    nextPhotoSrc?: string
  ) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    const source = nextPhotoSrc ?? active?.photoSrc ?? cropModalData?.photoSrc;
    setCropModalData(null);
    if (!active || !source) return;
    await replaceObjectWithRenderedPhoto(active, source, nextState);
  };

  const handleFramePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const canvas = fabricRef.current;
      const active = canvas?.getActiveObject() as
        | WorkspaceFabricObject
        | undefined;
      if (typeof dataUrl !== 'string' || !canvas || !active) return;

      const nextCrop: PhotoFrameState = {
        ...DEFAULT_PHOTO_FRAME_STATE,
        ...(active.photoCrop ?? {}),
        zoom: 1,
        panX: 0,
        panY: 0,
      };
      await replaceObjectWithRenderedPhoto(active, dataUrl, nextCrop);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const canvas = fabricRef.current;
      if (typeof dataUrl !== 'string' || !canvas) return;

      // If an empty Photo Frame is currently selected, fill it directly!
      const active = canvas.getActiveObject() as
        | WorkspaceFabricObject
        | undefined;
      if (active?.photoFrameEmpty) {
        const nextCrop: PhotoFrameState = {
          ...DEFAULT_PHOTO_FRAME_STATE,
          ...(active.photoCrop ?? {}),
        };
        await replaceObjectWithRenderedPhoto(active, dataUrl, nextCrop);
        return;
      }

      const img = (await fabric.FabricImage.fromURL(dataUrl, {
        crossOrigin: 'anonymous',
      })) as WorkspaceFabricObject;
      const maxDim = 160;
      const scale = Math.min(
        maxDim / (img.width || 160),
        maxDim / (img.height || 160),
        1
      );
      img.photoSrc = dataUrl;
      img.photoFrameEmpty = false;
      img.photoCrop = { ...DEFAULT_PHOTO_FRAME_STATE };
      img.set({
        left: canvas.getWidth() / 2,
        top: canvas.getHeight() / 2 - 120,
        scaleX: scale,
        scaleY: scale,
        originX: 'center',
        originY: 'center',
      });
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.requestRenderAll();
      syncSelectionState(canvas);
      pushHistory(canvas);
    };
    reader.readAsDataURL(file);
  };

  // =========================================================================
  // Contextual Property Updaters + Lock / Quick Alignment
  // =========================================================================
  const updateActiveObject = (
    updater: (obj: fabric.FabricObject) => void
  ) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    updater(active);
    active.setCoords();
    canvas.requestRenderAll();
    setSelectedProps(extractObjectProps(active));
    pushHistory(canvas);
  };

  const handleSelectFont = async (fontId: string) => {
    await ensureFontLoaded(fontId);
    updateActiveObject((o) => {
      const textObj = o as fabric.IText;
      textObj.set('fontFamily', fontId);
      if (typeof textObj.initDimensions === 'function') {
        textObj.initDimensions();
      }
    });
    setFontPickerOpen(false);
  };

  const handleToggleLock = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    const nextLocked = !(active.lockMovementX && active.lockMovementY);
    active.set({
      lockMovementX: nextLocked,
      lockMovementY: nextLocked,
      lockScalingX: nextLocked,
      lockScalingY: nextLocked,
      lockRotation: nextLocked,
      hasControls: !nextLocked,
    });
    active.setCoords();
    canvas.requestRenderAll();
    setSelectedProps(extractObjectProps(active));
    pushHistory(canvas);
  };

  const handleAlignCenter = (axis: 'horizontal' | 'vertical') => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!canvas || !active) return;
    if (active.lockMovementX && active.lockMovementY) return;

    // Align relative to live QR center (or canvas center if aligning live QR itself)
    const qrObj = (canvas.getObjects() as WorkspaceFabricObject[]).find(
      (o) => o.qrObjectId === LIVE_QR_OBJECT_ID
    );
    const useCanvasCenter =
      !qrObj || active.qrObjectId === LIVE_QR_OBJECT_ID;
    const targetX = useCanvasCenter
      ? canvas.getWidth() / 2
      : qrObj.getCenterPoint().x;
    const targetY = useCanvasCenter
      ? canvas.getHeight() / 2
      : qrObj.getCenterPoint().y;

    const currentCenter = active.getCenterPoint();
    if (axis === 'horizontal') {
      active.set('left', (active.left ?? 0) + (targetX - currentCenter.x));
    } else {
      active.set('top', (active.top ?? 0) + (targetY - currentCenter.y));
    }
    active.setCoords();
    canvas.requestRenderAll();
    setSelectedProps(extractObjectProps(active));
    pushHistory(canvas);
  };

  const applyObjectGradient = (
    obj: fabric.FabricObject,
    startColor: string,
    endColor: string,
    angleDeg: number
  ) => {
    const grad = buildLinearGradient(startColor, endColor, angleDeg);
    const type = obj.type?.toLowerCase() ?? '';
    if (type === 'group' || type === 'activeselection') {
      const grp = obj as fabric.Group;
      grp.getObjects().forEach((child) => {
        const hasFill =
          Boolean(child.fill) &&
          (typeof child.fill === 'object' || !isWhiteOrEmptyColor(child.fill));
        if (hasFill) {
          child.set('fill', buildLinearGradient(startColor, endColor, angleDeg));
        }
      });
      grp.set('dirty', true);
    } else {
      obj.set('fill', grad);
    }
  };

  const recolorObject = (obj: fabric.FabricObject, color: string) => {
    const type = obj.type?.toLowerCase() ?? '';
    if (type === 'group' || type === 'activeselection') {
      const grp = obj as fabric.Group;
      const children = grp.getObjects();
      // Detect if the group is purely monochrome white (e.g., white Wi-Fi icon on dark header)
      const hasAnyNonWhite = children.some(
        (c) =>
          (c.fill &&
            (typeof c.fill === 'object' || !isWhiteOrEmptyColor(c.fill))) ||
          (c.stroke &&
            (typeof c.stroke === 'object' || !isWhiteOrEmptyColor(c.stroke)))
      );

      children.forEach((child) => {
        const childType = child.type?.toLowerCase() ?? '';
        if (childType === 'group') {
          recolorObject(child, color);
          return;
        }
        const isEmptyStr = (v: unknown) =>
          !v ||
          (typeof v === 'string' &&
            (v.trim() === '' ||
              v.trim().toLowerCase() === 'none' ||
              v.trim().toLowerCase() === 'transparent'));

        const shouldRecolorFill = hasAnyNonWhite
          ? Boolean(child.fill) &&
            (typeof child.fill === 'object' || !isWhiteOrEmptyColor(child.fill))
          : !isEmptyStr(child.fill);

        const shouldRecolorStroke = hasAnyNonWhite
          ? Boolean(child.stroke) &&
            (typeof child.stroke === 'object' || !isWhiteOrEmptyColor(child.stroke))
          : !isEmptyStr(child.stroke);

        if (shouldRecolorFill) {
          child.set('fill', color);
        }
        if (shouldRecolorStroke) {
          child.set('stroke', color);
        }
      });
      grp.set('dirty', true);
    } else if (type === 'line') {
      obj.set('stroke', color);
    } else {
      const fillEmpty =
        !obj.fill ||
        (typeof obj.fill === 'string' &&
          (obj.fill.trim() === '' ||
            obj.fill.trim().toLowerCase() === 'none' ||
            obj.fill.trim().toLowerCase() === 'transparent'));
      const hasStroke =
        Boolean(obj.stroke) &&
        (typeof obj.stroke === 'object' ||
          (typeof obj.stroke === 'string' &&
            obj.stroke.trim() !== '' &&
            obj.stroke.trim().toLowerCase() !== 'none' &&
            obj.stroke.trim().toLowerCase() !== 'transparent'));
      if (fillEmpty && hasStroke) {
        obj.set('stroke', color);
      } else {
        obj.set('fill', color);
      }
    }
  };

  const handleCopyActive = async () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!canvas || !active) return;
    const cloned = (await active.clone([
      ...SERIALIZED_CUSTOM_PROPS,
    ])) as WorkspaceFabricObject;
    // Strip live QR ID on copy so the original remains the single live QR
    if (cloned.qrObjectId === LIVE_QR_OBJECT_ID) {
      delete cloned.qrObjectId;
    }
    clipboardRef.current = cloned;
    setHasClipboard(true);
  };

  const handlePasteClipboard = async () => {
    const canvas = fabricRef.current;
    if (!canvas || !clipboardRef.current) return;
    const cloned = (await clipboardRef.current.clone([
      ...SERIALIZED_CUSTOM_PROPS,
    ])) as WorkspaceFabricObject;
    if (cloned.qrObjectId === LIVE_QR_OBJECT_ID) {
      delete cloned.qrObjectId;
    }
    cloned.set({
      left: (cloned.left ?? canvas.getWidth() / 2) + 20,
      top: (cloned.top ?? canvas.getHeight() / 2) + 20,
      lockMovementX: false,
      lockMovementY: false,
      lockScalingX: false,
      lockScalingY: false,
      lockRotation: false,
      hasControls: true,
    });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const handleDuplicate = async () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!canvas || !active) return;
    const cloned = (await active.clone([
      ...SERIALIZED_CUSTOM_PROPS,
    ])) as WorkspaceFabricObject;
    // If duplicating the live QR, clone it as a static image so there is always only 1 live QR
    if (cloned.qrObjectId === LIVE_QR_OBJECT_ID) {
      delete cloned.qrObjectId;
    }
    cloned.set({
      left: (active.left ?? 0) + 20,
      top: (active.top ?? 0) + 20,
      lockMovementX: false,
      lockMovementY: false,
      lockScalingX: false,
      lockScalingY: false,
      lockRotation: false,
      hasControls: true,
    });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
    syncSelectionState(canvas);
    pushHistory(canvas);
  };

  const handleDelete = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject() as
      | WorkspaceFabricObject
      | undefined;
    if (!canvas || !active || active.qrObjectId === LIVE_QR_OBJECT_ID) return;
    if (active.lockMovementX && active.lockMovementY) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setSelectedProps(null);
    pushHistory(canvas);
  };

  const handleResetToQrOnly = async () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    await ensureWorkspaceFontsLoaded();
    setActiveModularTpl('qr-only');
    onResetStyle();
    await applyModularTemplate(canvas, 'qr-only', isThai);
    setSelectedProps(null);
    pushHistory(canvas);
  };

  const handleSelectUnifiedTemplate = async (item: UnifiedTemplateItem) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    await ensureWorkspaceFontsLoaded();
    const { style, suggestedType } = buildStyleFromUnifiedTemplate(
      item,
      locale
    );
    setActiveModularTpl(item.modularId ?? 'minimal-card');
    onApplyQrTemplate(style, item.id, suggestedType);
    await applyUnifiedTemplateToCanvas(canvas, item, isThai);
    setSelectedProps(null);
    pushHistory(canvas);
  };

  const handleExport = async (mode: WorkspaceExportMode) => {
    const canvas = fabricRef.current;
    if (!canvas || isExporting) return;
    const exportFormat: ExportFormat = mode === 'pdf' ? 'pdf' : 'png';
    setExportMenuOpen(false);
    setActiveExportFormat(exportFormat);
    setExportResult(null);
    setDownloadModalOpen(true);
    setIsExporting(true);
    try {
      await ensureWorkspaceFontsLoaded();
      const result = await exportWorkspaceCanvas(
        canvas,
        mode,
        'qreating-design'
      );
      setExportResult(result);
      trackEvent({
        eventType: 'qr_download',
        qrType: activeType,
        format: exportFormat,
        isImageQr: Boolean(styleConfig.imageQrDataUrl),
        isMember: isLoggedIn,
        locale,
        path: '/canvas',
      });
    } catch (err) {
      console.error('Canvas export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenSaveModal = () => {
    const defaultName = `${activeType.toUpperCase()} — ${payload.slice(0, 32)}`;
    setSaveName(defaultName);
    setSaveSuccess(false);
    setSaveModalOpen(true);
  };

  const handleConfirmSave = async () => {
    if (isSavingQr) return;
    setIsSavingQr(true);
    try {
      let workspaceCanvasJson: string | null = null;
      let previewDataUrl: string | null = null;
      const canvas = fabricRef.current;

      if (canvas) {
        const prevActive = canvas.getActiveObject();
        canvas.discardActiveObject();
        canvas.requestRenderAll();

        // 1. Capture tightly-cropped JPEG preview snapshot for identical Vault thumbnails
        const objs = canvas.getObjects();
        if (objs.length > 0) {
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const obj of objs) {
            const b = obj.getBoundingRect();
            minX = Math.min(minX, b.left);
            minY = Math.min(minY, b.top);
            maxX = Math.max(maxX, b.left + b.width);
            maxY = Math.max(maxY, b.top + b.height);
          }
          const pad = 12;
          const cropL = Math.max(0, Math.floor(minX - pad));
          const cropT = Math.max(0, Math.floor(minY - pad));
          const cropW = Math.max(
            40,
            Math.min(canvas.getWidth() - cropL, Math.ceil(maxX - minX + pad * 2))
          );
          const cropH = Math.max(
            40,
            Math.min(canvas.getHeight() - cropT, Math.ceil(maxY - minY + pad * 2))
          );
          const targetMax = 360;
          const mult = Math.min(1, targetMax / Math.max(cropW, cropH));
          try {
            previewDataUrl = canvas.toDataURL({
              format: 'jpeg',
              quality: 0.82,
              left: cropL,
              top: cropT,
              width: cropW,
              height: cropH,
              multiplier: mult,
            });
          } catch {
            // Non-blocking fallback
          }
        }

        // 2. Serialize full Canvas state for lossless re-editing (strip heavy live-QR base64 src)
        try {
          const serialized = canvas.toObject([
            'qrObjectId',
            'photoSrc',
            'photoFrameEmpty',
            'photoCrop',
          ]) as { objects?: Array<Record<string, unknown>> };
          if (Array.isArray(serialized.objects)) {
            serialized.objects = serialized.objects.map((o) => {
              if (o.qrObjectId === LIVE_QR_OBJECT_ID) {
                return {
                  ...o,
                  src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
                };
              }
              return o;
            });
          }
          workspaceCanvasJson = JSON.stringify(serialized);
        } catch {
          // Non-blocking fallback
        }

        if (prevActive) {
          canvas.setActiveObject(prevActive);
          canvas.requestRenderAll();
        }
      }

      const ok = await onSaveToAccount(saveName.trim(), {
        activeTemplateId,
        workspaceCanvasJson,
        previewDataUrl,
      });
      if (ok) {
        setSaveSuccess(true);
        window.setTimeout(() => {
          setSaveModalOpen(false);
          setSaveSuccess(false);
        }, 1000);
      } else if (!isLoggedIn) {
        setSaveModalOpen(false);
      }
    } finally {
      setIsSavingQr(false);
    }
  };

  if (!isOpen) return null;

  // =========================================================================
  // Shared Panel Renderers (Elements / Templates / Properties)
  // =========================================================================
  const renderElementsPanel = () => {
    const allShapes = [
      { id: 'card', icon: Square, label: t('elements.roundedCard') },
      { id: 'square', icon: Square, label: t('elements.square') },
      { id: 'border', icon: Square, label: t('elements.borderFrame') },
      { id: 'dashedCard', icon: Square, label: t('elements.dashedCard') },
      { id: 'circle', icon: CircleIcon, label: t('elements.circle') },
      { id: 'pill', icon: Shapes, label: t('elements.pillBadge') },
      { id: 'ring', icon: CircleIcon, label: t('elements.ring') },
      { id: 'triangle', icon: Triangle, label: t('elements.triangle') },
      { id: 'diamond', icon: Diamond, label: t('elements.diamond') },
      { id: 'pentagon', icon: Pentagon, label: t('elements.pentagon') },
      { id: 'hexagon', icon: Hexagon, label: t('elements.hexagon') },
      { id: 'star', icon: Star, label: t('elements.star') },
      { id: 'divider', icon: Minus, label: t('elements.divider') },
      { id: 'dashedLine', icon: Minus, label: t('elements.dashedLine') },
    ] as const;

    const displayedShapes =
      showAllShapes || elemFilter === 'shapes'
        ? allShapes
        : allShapes.slice(0, 6);

    const generalStickers = WORKSPACE_STICKERS.filter(
      (s) => s.collection !== 'thai'
    );
    const thaiStickers = WORKSPACE_STICKERS.filter(
      (s) => s.collection === 'thai'
    );

    const displayedStickers =
      showAllStickers || elemFilter === 'stickers'
        ? generalStickers
        : generalStickers.slice(0, 8);

    const allLogos: BuiltInLogoId[] =
      logoCat === 'all'
        ? LOGO_CATEGORY_GROUPS.flatMap((g) => g.logos)
        : LOGO_CATEGORY_GROUPS.find((g) => g.id === logoCat)?.logos ?? [];

    const displayedLogos =
      showAllLogos || elemFilter === 'logos' ? allLogos : allLogos.slice(0, 12);

    return (
      <div className="space-y-4">
        {/* Canva-style Sub-Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            ['all', 'thai', 'text', 'shapes', 'stickers', 'logos', 'frames'] as const
          ).map((f) => {
            const active = elemFilter === f;
            const isThaiSpecial = f === 'thai';
            return (
              <button
                key={f}
                type="button"
                onClick={() => setElemFilter(f)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  isThaiSpecial
                    ? active
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                      : 'border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-800 hover:from-amber-100 hover:to-orange-100'
                    : active
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-orange-50/70 text-zinc-600 hover:bg-orange-100/70 hover:text-orange-700'
                }`}
              >
                {isThaiSpecial && (
                  <Crown
                    className={`h-3 w-3 ${active ? 'text-amber-100' : 'text-amber-600'}`}
                  />
                )}
                {t(`elements.filters.${f}`)}
              </button>
            );
          })}
        </div>

        {/* Upload Custom Logo / Image */}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/40 px-4 py-3 text-xs font-bold text-orange-700 transition hover:border-orange-400 hover:bg-orange-50 sm:text-sm">
          <Upload className="h-4 w-4" />
          <span>{t('elements.uploadButton')}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleUploadImage}
            className="hidden"
          />
        </label>

        {/* Text Presets (Clean 3 Canva Essentials) */}
        {(elemFilter === 'all' || elemFilter === 'text') && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {t('elements.textGroup')}
            </p>
            <div className="mt-2 space-y-1.5">
              <button
                type="button"
                onClick={() => addTextPreset('heading')}
                className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-left transition hover:border-orange-400 hover:bg-orange-50/40"
              >
                <span className="text-base font-extrabold text-zinc-900">
                  {t('elements.heading')}
                </span>
                <span className="text-[10px] font-medium text-zinc-400">
                  30px
                </span>
              </button>
              <button
                type="button"
                onClick={() => addTextPreset('subheading')}
                className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-left transition hover:border-orange-400 hover:bg-orange-50/40"
              >
                <span className="text-sm font-bold text-zinc-700">
                  {t('elements.subheading')}
                </span>
                <span className="text-[10px] font-medium text-zinc-400">
                  20px
                </span>
              </button>
              <button
                type="button"
                onClick={() => addTextPreset('body')}
                className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-left transition hover:border-orange-400 hover:bg-orange-50/40"
              >
                <span className="text-xs font-medium text-zinc-600">
                  {t('elements.body')}
                </span>
                <span className="text-[10px] font-medium text-zinc-400">
                  15px
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Shapes & Cards (Compact 6 + "More" toggle) */}
        {(elemFilter === 'all' || elemFilter === 'shapes') && (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('elements.shapesGroup')}
              </p>
              {elemFilter === 'all' && allShapes.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllShapes((p) => !p)}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700"
                >
                  {showAllShapes
                    ? t('elements.showLess')
                    : t('elements.showMore', { count: allShapes.length - 6 })}
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {displayedShapes.map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => addShape(id)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-1.5 py-2 text-[10px] font-semibold text-zinc-700 transition hover:border-orange-400 hover:bg-orange-50/40 hover:text-zinc-900"
                >
                  <Icon className="h-4 w-4 text-zinc-800" />
                  <span className="max-w-full truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Thai Heritage (ชุดไทย) Photorealistic Transparent Ornaments + Vector Accents */}
        {(elemFilter === 'all' || elemFilter === 'thai') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                {t('elements.thaiHeritageGroup')}
              </p>
              {elemFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setElemFilter('thai')}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700"
                >
                  {t('elements.showMore', { count: THAI_IMAGE_ORNAMENTS.length - 6 })}
                </button>
              )}
            </div>

            {/* 14 Photorealistic Royal Thai Ornaments (Transparent WebP) */}
            <div className="grid grid-cols-3 gap-1.5">
              {(elemFilter === 'thai'
                ? THAI_IMAGE_ORNAMENTS
                : THAI_IMAGE_ORNAMENTS.slice(0, 6)
              ).map((orn) => (
                <button
                  key={orn.id}
                  type="button"
                  onClick={() => addThaiImageOrnament(orn)}
                  className="group flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-200/80 bg-white p-1.5 text-[10px] font-semibold text-zinc-700 transition hover:border-amber-500 hover:bg-amber-50/50"
                >
                  <span
                    className={`flex h-12 w-full items-center justify-center overflow-hidden rounded-lg p-1 ${
                      orn.darkPreview ? 'bg-zinc-900' : 'bg-stone-100'
                    }`}
                  >
                    <img
                      src={orn.src}
                      alt={isThai ? orn.nameTh : orn.nameEn}
                      className="max-h-full max-w-full object-contain transition group-hover:scale-105"
                      loading="lazy"
                    />
                  </span>
                  <span className="max-w-full truncate">
                    {isThai ? orn.nameTh : orn.nameEn}
                  </span>
                </button>
              ))}
            </div>

            {elemFilter === 'thai' && (
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {thaiStickers.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSticker(s.id)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-200/80 bg-amber-50/30 p-2 text-[10px] font-semibold text-zinc-700 transition hover:border-amber-500 hover:bg-amber-50"
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full"
                      dangerouslySetInnerHTML={{
                        __html: s.buildSvg(s.defaultColor),
                      }}
                    />
                    <span className="max-w-full truncate">
                      {t(`elements.stickers.${s.id}`)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Built-in Minimalist Recolorable SVG Stickers (Compact 8 + "More" toggle) */}
        {(elemFilter === 'all' || elemFilter === 'stickers') && (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('elements.stickersGroup')}
              </p>
              {elemFilter === 'all' && generalStickers.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllStickers((p) => !p)}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700"
                >
                  {showAllStickers
                    ? t('elements.showLess')
                    : t('elements.showMore', {
                        count: generalStickers.length - 8,
                      })}
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {displayedStickers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => addSticker(s.id)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white p-2 text-[10px] font-semibold text-zinc-700 transition hover:border-orange-400 hover:bg-orange-50/40"
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full"
                    dangerouslySetInnerHTML={{
                      __html: s.buildSvg(s.defaultColor),
                    }}
                  />
                  <span className="max-w-full truncate">
                    {t(`elements.stickers.${s.id}`)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Built-in 52 Brand & Utility Logos (Compact 12 + "More" toggle) */}
        {(elemFilter === 'all' || elemFilter === 'logos') && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('elements.brandLogosGroup')} ({allLogos.length})
              </p>
              {elemFilter === 'all' && allLogos.length > 12 && (
                <button
                  type="button"
                  onClick={() => setShowAllLogos((p) => !p)}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700"
                >
                  {showAllLogos
                    ? t('elements.showLess')
                    : t('elements.showMore', { count: allLogos.length - 12 })}
                </button>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(
                ['all', 'social', 'foodWifi', 'paymentShop', 'business'] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLogoCat(cat)}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    logoCat === cat
                      ? 'bg-orange-500 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                >
                  {tLogos(`categories.${cat}`)}
                </button>
              ))}
            </div>
            <div className="mt-2 grid max-h-[260px] grid-cols-4 gap-1.5 overflow-y-auto pr-1">
              {displayedLogos.map((logoId) => (
                <button
                  key={logoId}
                  type="button"
                  onClick={() => addBuiltInLogo(logoId)}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white p-1.5 text-[10px] font-semibold text-zinc-700 transition hover:border-orange-400 hover:bg-orange-50/40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={PRESET_LOGO_DATA_URLS[logoId]}
                    alt={tLogos(logoId)}
                    className="h-7 w-7 rounded-lg"
                  />
                  <span className="w-full truncate text-center">
                    {tLogos(logoId)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Canva-style Photo Frames (placed cleanly at the bottom of Elements!) */}
        {(elemFilter === 'all' || elemFilter === 'frames') && (
          <div className="border-t border-orange-100 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              {t('elements.photoFramesGroup')}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              {t('elements.photoFramesHint')}
            </p>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {PHOTO_FRAME_SHAPES.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => void addPhotoFrame(frame.id)}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-2.5 text-[11px] font-semibold text-zinc-700 transition hover:border-orange-400 hover:bg-orange-50/40"
                >
                  <svg
                    viewBox={frame.viewBox}
                    className="h-9 w-9"
                    aria-hidden="true"
                  >
                    <defs>
                      <clipPath id={`pf-thumb-${frame.id}`}>
                        <path d={frame.svgPath} />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#pf-thumb-${frame.id})`}>
                      <rect width="40" height="40" fill="#bae6fd" />
                      <circle cx="28" cy="12" r="4" fill="#fef08a" />
                      <path
                        d="M0 30 Q14 18 26 28 T40 26 V40 H0 Z"
                        fill="#4ade80"
                      />
                    </g>
                    <path
                      d={frame.svgPath}
                      fill="none"
                      stroke="#18181b"
                      strokeOpacity="0.22"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="max-w-full truncate">
                    {t(`elements.photoFrames.${frame.id}`)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTemplatesPanel = () => {
    const filteredTemplates =
      tplCat === 'all'
        ? UNIFIED_TEMPLATE_CATALOG
        : tplCat === 'thai'
          ? UNIFIED_TEMPLATE_CATALOG.filter((item) => item.collection === 'thai')
          : UNIFIED_TEMPLATE_CATALOG.filter((item) => item.category === tplCat);

    return (
      <div className="space-y-3">
        <p className="text-[11px] text-zinc-500">{t('templates.subtitle')}</p>

        {/* Single Unified Category Filter Pills (identical to Generator!) */}
        <div className="flex flex-wrap gap-1">
          {(
            [
              'all',
              'thai',
              'cafe',
              'payment',
              'social',
              'business',
            ] as ModularTemplateCategory[]
          ).map((cat) => {
            const active = tplCat === cat;
            const isThaiSpecial = cat === 'thai';
            const count =
              cat === 'all'
                ? UNIFIED_TEMPLATE_CATALOG.length
                : cat === 'thai'
                  ? UNIFIED_TEMPLATE_CATALOG.filter(
                      (x) => x.collection === 'thai'
                    ).length
                  : UNIFIED_TEMPLATE_CATALOG.filter((x) => x.category === cat)
                      .length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setTplCat(cat)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  isThaiSpecial
                    ? active
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                      : 'border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-800 hover:from-amber-100 hover:to-orange-100'
                    : active
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-orange-50/70 text-zinc-600 hover:bg-orange-100/70 hover:text-orange-700'
                }`}
              >
                {isThaiSpecial && (
                  <Crown
                    className={`h-3 w-3 ${active ? 'text-amber-100' : 'text-amber-600'}`}
                  />
                )}
                <span>{t(`templates.categories.${cat}`)}</span>
                <span
                  className={`rounded-full px-1 text-[9px] ${
                    active
                      ? 'bg-white/25 text-white'
                      : isThaiSpecial
                        ? 'bg-amber-200/70 text-amber-900'
                        : 'bg-white/80 text-zinc-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Reset to QR Only button */}
        <button
          type="button"
          onClick={() => void handleResetToQrOnly()}
          className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
            activeTemplateId === null && activeModularTpl === 'qr-only'
              ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
              : 'border-dashed border-orange-200 bg-orange-50/30 text-zinc-800 hover:border-orange-400'
          }`}
        >
          <div className="min-w-0">
            <span className="block text-xs font-extrabold">
              {t('templates.items.qr-only.name')}
            </span>
            <span
              className={`block truncate text-[10px] ${
                activeTemplateId === null && activeModularTpl === 'qr-only'
                  ? 'text-orange-50'
                  : 'text-zinc-500'
              }`}
            >
              {t('templates.items.qr-only.desc')}
            </span>
          </div>
          <QrCode className="h-4 w-4 shrink-0" />
        </button>

        {/* Large, Clean Real-Preview Unified 2-Column Template Grid */}
        <div className="grid grid-cols-2 gap-3">
          {filteredTemplates.map((item) => {
            const active = activeTemplateId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleSelectUnifiedTemplate(item)}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition ${
                  active
                    ? 'border-orange-500 shadow-sm ring-2 ring-orange-500/25'
                    : 'border-zinc-200/90 hover:border-orange-300 hover:shadow-sm'
                }`}
              >
                {active && (
                  <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-white shadow">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <UnifiedTemplateThumbnail
                  item={item}
                  isThai={isThai}
                  className="h-44 sm:h-48"
                />
                <div className="border-t border-zinc-100 bg-white px-2.5 py-2">
                  <span className="block truncate text-[12px] font-bold text-zinc-900">
                    {isThai ? item.nameTh : item.nameEn}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPropertiesPanel = () => {
    if (!selectedProps) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-orange-50/30 px-4 py-10 text-center">
          <Sliders className="h-7 w-7 text-orange-300" />
          <p className="mt-2 text-xs font-bold text-zinc-700">
            {t('properties.emptyTitle')}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {t('properties.emptyDesc')}
          </p>
        </div>
      );
    }

    if (selectedProps.isQr) {
      return (
        <div className="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/40 p-4 text-center">
          <QrCode className="mx-auto h-7 w-7 text-orange-500" />
          <p className="text-xs font-extrabold text-zinc-900">
            {t('properties.qrSelectedTitle')}
          </p>
          <p className="text-[11px] text-zinc-600">
            {t('properties.qrSelectedDesc')}
          </p>
          <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            {t('properties.layerGroup')}
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateActiveObject((o) =>
                  fabricRef.current?.bringObjectForward(o)
                )
              }
              className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-orange-50"
            >
              <ArrowUpToLine className="h-3.5 w-3.5" />
              {t('properties.bringForward')}
            </button>
            <button
              type="button"
              onClick={() =>
                updateActiveObject((o) =>
                  fabricRef.current?.sendObjectBackwards(o)
                )
              }
              className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-orange-50"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              {t('properties.sendBackward')}
            </button>
          </div>
        </div>
      );
    }

    const activePhotoCrop: PhotoFrameState = {
      ...DEFAULT_PHOTO_FRAME_STATE,
      ...(selectedProps.photoCrop ?? {}),
    };

    return (
      <div className="space-y-4">
        {/* Photo Frame & Image Crop / Pan / Zoom Controls */}
        {(selectedProps.photoFrameEmpty || selectedProps.hasEditablePhoto) && (
          <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50/35 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-900">
                <Crop className="h-3.5 w-3.5 text-orange-500" />
                <span>
                  {selectedProps.photoFrameEmpty
                    ? t('properties.photoFrameTitle')
                    : t('properties.cropTitle')}
                </span>
              </div>
              {selectedProps.hasEditablePhoto && (
                <button
                  type="button"
                  onClick={() =>
                    void updateActivePhotoCrop({
                      zoom: 1,
                      panX: 0,
                      panY: 0,
                      aspect: 'auto',
                    })
                  }
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-600 hover:text-orange-700"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t('properties.resetCrop')}
                </button>
              )}
            </div>

            {/* Camera-App Crop Popup Button + Insert / Replace Photo Button */}
            {selectedProps.hasEditablePhoto ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenCropModal}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600"
                >
                  <Crop className="h-3.5 w-3.5" />
                  <span>{t('cropModal.openButton')}</span>
                </button>
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-bold text-orange-700 transition hover:border-orange-400 hover:bg-orange-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t('properties.replacePhoto')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFramePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 transition hover:bg-orange-600">
                <Upload className="h-3.5 w-3.5" />
                <span>{t('properties.insertPhoto')}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFramePhotoUpload}
                  className="hidden"
                />
              </label>
            )}

            {selectedProps.photoFrameEmpty && (
              <p className="text-center text-[10px] text-zinc-500">
                {t('properties.dragDropFrameHint')}
              </p>
            )}

            {/* Frame Shape Visual Icon Selector (shows exact silhouette!) */}
            <div>
              <span className="block text-[11px] font-bold text-zinc-600">
                {t('properties.frameShape')}
              </span>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {(
                  [
                    ...(selectedProps.photoFrameEmpty
                      ? []
                      : (['none'] as const)),
                    'rounded',
                    'circle',
                    'arch',
                    'hexagon',
                    'star',
                    'heart',
                    'diamond',
                    'pill',
                  ] as PhotoFrameShape[]
                ).map((shapeId) => {
                  const active = activePhotoCrop.shape === shapeId;
                  const sw = shapeId === 'pill' ? 32 : shapeId === 'arch' ? 24 : 28;
                  const sh = shapeId === 'pill' ? 18 : shapeId === 'arch' ? 30 : 28;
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
                        void updateActivePhotoCrop({ shape: shapeId })
                      }
                      className={`flex h-11 items-center justify-center rounded-xl border transition ${
                        active
                          ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-400 hover:bg-orange-50/50'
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
                          fill={active ? 'rgba(255,255,255,0.28)' : '#fed7aa'}
                          stroke={active ? '#ffffff' : '#ea580c'}
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Text Controls */}
        {selectedProps.kind === 'text' && (() => {
          const activeFontDef = WORKSPACE_FONTS.find(
            (f) => f.id === selectedProps.fontFamily
          );
          const localFontCount = localScriptCode
            ? WORKSPACE_FONTS.filter((f) =>
                f.scripts.includes(localScriptCode)
              ).length
            : 0;
          const visibleFonts =
            fontFilterLocalOnly && localScriptCode
              ? WORKSPACE_FONTS.filter((f) =>
                  f.scripts.includes(localScriptCode)
                )
              : WORKSPACE_FONTS;

          return (
          <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50/30 p-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-bold text-zinc-600">
                  {t('properties.fontFamily')} ({WORKSPACE_FONTS.length})
                </label>
                {localScriptCode && (
                  <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-extrabold text-orange-700">
                    {t('properties.localBadgeHint', { code: localScriptCode })}
                  </span>
                )}
              </div>

              {/* Canva-style Font Picker Trigger */}
              <button
                type="button"
                onClick={() => {
                  ensureAllCatalogFontsRequested();
                  setFontPickerOpen((p) => !p);
                }}
                className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left transition hover:border-orange-400 focus:border-orange-500 focus:outline-none"
              >
                <span
                  className="truncate text-sm font-semibold text-zinc-900"
                  style={{
                    fontFamily: `"${selectedProps.fontFamily}", sans-serif`,
                  }}
                >
                  {activeFontDef?.label ?? selectedProps.fontFamily}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {(activeFontDef?.scripts ?? ['EN']).map((code) => (
                    <span
                      key={code}
                      className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                        code === localScriptCode
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-zinc-100 text-zinc-500'
                      }`}
                    >
                      {code}
                    </span>
                  ))}
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-zinc-400 transition-transform ${
                      fontPickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {/* Expandable Font Catalog List with Local Language Filter & Live Preview */}
              {fontPickerOpen && (
                <div className="mt-1.5 overflow-hidden rounded-xl border border-orange-200 bg-white shadow-lg">
                  {localScriptCode && (
                    <div className="flex items-center gap-1 border-b border-orange-100 bg-orange-50/40 p-1.5">
                      <button
                        type="button"
                        onClick={() => setFontFilterLocalOnly(false)}
                        className={`flex-1 rounded-lg py-1 text-[10px] font-bold transition ${
                          !fontFilterLocalOnly
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'text-zinc-600 hover:bg-white'
                        }`}
                      >
                        {t('properties.fontFilterAll', {
                          count: WORKSPACE_FONTS.length,
                        })}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFontFilterLocalOnly(true)}
                        className={`flex-1 rounded-lg py-1 text-[10px] font-bold transition ${
                          fontFilterLocalOnly
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'text-zinc-600 hover:bg-white'
                        }`}
                      >
                        {t('properties.fontFilterLocal', {
                          code: localScriptCode,
                          count: localFontCount,
                        })}
                      </button>
                    </div>
                  )}

                  <div className="max-h-56 divide-y divide-zinc-100 overflow-y-auto p-1">
                    {visibleFonts.map((f) => {
                      const isSelected = selectedProps.fontFamily === f.id;
                      const supportsLocal = localScriptCode
                        ? f.scripts.includes(localScriptCode)
                        : false;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => void handleSelectFont(f.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                            isSelected
                              ? 'bg-orange-50 text-orange-800'
                              : 'text-zinc-800 hover:bg-zinc-50'
                          }`}
                        >
                          <span
                            className="truncate text-sm font-semibold"
                            style={{ fontFamily: `"${f.id}", sans-serif` }}
                          >
                            {f.label}
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            {f.scripts.map((code) => (
                              <span
                                key={code}
                                className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                                  code === localScriptCode && supportsLocal
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {code}
                              </span>
                            ))}
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-orange-600" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-zinc-600">
                  {t('properties.fontSize')}
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={selectedProps.fontSize}
                  onChange={(e) =>
                    updateActiveObject((o) => {
                      (o as fabric.IText).set(
                        'fontSize',
                        Math.max(10, Number(e.target.value) || 18)
                      );
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-zinc-800 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-[11px] font-bold text-zinc-600">
                  {t('properties.style')}
                </span>
                <div className="mt-1 flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveObject((o) => {
                        const isBold =
                          selectedProps.fontWeight === 'bold' ||
                          selectedProps.fontWeight === '700';
                        (o as fabric.IText).set(
                          'fontWeight',
                          isBold ? 'normal' : '700'
                        );
                      })
                    }
                    className={`flex-1 rounded-lg border py-1.5 transition ${
                      selectedProps.fontWeight === 'bold' ||
                      selectedProps.fontWeight === '700'
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700'
                    }`}
                  >
                    <Bold className="mx-auto h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveObject((o) => {
                        const isItalic = selectedProps.fontStyle === 'italic';
                        (o as fabric.IText).set(
                          'fontStyle',
                          isItalic ? 'normal' : 'italic'
                        );
                      })
                    }
                    className={`flex-1 rounded-lg border py-1.5 transition ${
                      selectedProps.fontStyle === 'italic'
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700'
                    }`}
                  >
                    <Italic className="mx-auto h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight },
                ] as const
              ).map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    updateActiveObject((o) => {
                      (o as fabric.IText).set('textAlign', id);
                    })
                  }
                  className={`rounded-lg border py-1.5 transition ${
                    selectedProps.textAlign === id
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700'
                  }`}
                >
                  <Icon className="mx-auto h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
          );
        })()}

        {/* Fill & Stroke Colors + Solid/Gradient Switch + No Fill / No Border / Border Width */}
        {selectedProps.kind !== 'image' && (
          <div className="space-y-3">
            {/* Solid vs Gradient Mode Toggle (for cards, arch headers, shapes, text, filled icons) */}
            {selectedProps.supportsGradient && (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveObject((o) =>
                      recolorObject(o, selectedProps.gradientStart || selectedProps.fill)
                    )
                  }
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    selectedProps.fillMode === 'solid'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {isThai ? 'สีเดียว' : 'Solid'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveObject((o) =>
                      applyObjectGradient(
                        o,
                        selectedProps.gradientStart || selectedProps.fill,
                        selectedProps.gradientEnd || '#fbbf24',
                        selectedProps.gradientAngle
                      )
                    )
                  }
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    selectedProps.fillMode === 'gradient'
                      ? 'bg-white text-orange-600 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {isThai ? 'ไล่เฉดสี' : 'Gradient'}
                </button>
              </div>
            )}

            {/* Gradient Controls (Start / End / Swap / Angle / Studio Presets) */}
            {selectedProps.supportsGradient &&
            selectedProps.fillMode === 'gradient' ? (
              <div className="space-y-2.5 rounded-2xl border border-orange-100/90 bg-orange-50/35 p-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-500">
                      {isThai ? 'สีเริ่มต้น' : 'Start'}
                    </span>
                    <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2 py-1">
                      <input
                        type="color"
                        value={selectedProps.gradientStart}
                        onChange={(e) =>
                          updateActiveObject((o) =>
                            applyObjectGradient(
                              o,
                              e.target.value,
                              selectedProps.gradientEnd,
                              selectedProps.gradientAngle
                            )
                          )
                        }
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[10px] uppercase text-zinc-700">
                        {selectedProps.gradientStart}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-zinc-500">
                      {isThai ? 'สีปลายทาง' : 'End'}
                    </span>
                    <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2 py-1">
                      <input
                        type="color"
                        value={selectedProps.gradientEnd}
                        onChange={(e) =>
                          updateActiveObject((o) =>
                            applyObjectGradient(
                              o,
                              selectedProps.gradientStart,
                              e.target.value,
                              selectedProps.gradientAngle
                            )
                          )
                        }
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[10px] uppercase text-zinc-700">
                        {selectedProps.gradientEnd}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Angle Slider + Quick Direction Pills + Swap */}
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-zinc-600">
                    <span>{isThai ? 'องศาไล่สี' : 'Angle'}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveObject((o) =>
                            applyObjectGradient(
                              o,
                              selectedProps.gradientEnd,
                              selectedProps.gradientStart,
                              selectedProps.gradientAngle
                            )
                          )
                        }
                        className="rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600 hover:border-orange-300 hover:text-orange-600"
                      >
                        ⇄ {isThai ? 'สลับ' : 'Swap'}
                      </button>
                      <span className="font-mono text-zinc-700">
                        {selectedProps.gradientAngle}°
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={selectedProps.gradientAngle}
                    onChange={(e) =>
                      updateActiveObject((o) =>
                        applyObjectGradient(
                          o,
                          selectedProps.gradientStart,
                          selectedProps.gradientEnd,
                          Number(e.target.value)
                        )
                      )
                    }
                    className="mt-1 w-full accent-orange-500"
                  />
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    {[
                      { deg: 0, label: '→' },
                      { deg: 45, label: '↘' },
                      { deg: 90, label: '↓' },
                      { deg: 135, label: '↙' },
                    ].map((d) => (
                      <button
                        key={d.deg}
                        type="button"
                        onClick={() =>
                          updateActiveObject((o) =>
                            applyObjectGradient(
                              o,
                              selectedProps.gradientStart,
                              selectedProps.gradientEnd,
                              d.deg
                            )
                          )
                        }
                        className={`rounded-lg border py-1 text-xs font-bold transition ${
                          selectedProps.gradientAngle === d.deg
                            ? 'border-orange-500 bg-orange-500 text-white'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-300'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Curated Studio Gradient Presets */}
                <div>
                  <span className="block text-[10px] font-bold text-zinc-500">
                    {isThai ? 'ชุดไล่สีแนะนำ' : 'Gradient Presets'}
                  </span>
                  <div className="mt-1.5 grid grid-cols-8 gap-1.5">
                    {WORKSPACE_GRADIENT_PRESETS.map((gp) => (
                      <button
                        key={gp.id}
                        type="button"
                        title={gp.id}
                        onClick={() =>
                          updateActiveObject((o) =>
                            applyObjectGradient(o, gp.start, gp.end, gp.angle)
                          )
                        }
                        className="h-6 w-full rounded-full border border-black/10 shadow-xs transition hover:scale-110"
                        style={{
                          background: `linear-gradient(${gp.angle}deg, ${gp.start}, ${gp.end})`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2.5">
              {selectedProps.fillMode !== 'gradient' && (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-zinc-600">
                      {t('properties.fillColor')}
                    </span>
                    {(selectedProps.kind === 'rect' ||
                      selectedProps.kind === 'shape') && (
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveObject((o) => o.set('fill', 'transparent'))
                        }
                        className="text-[10px] font-semibold text-zinc-400 hover:text-orange-600"
                      >
                        {t('properties.noFill')}
                      </button>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2 py-1">
                    <input
                      type="color"
                      value={selectedProps.fill}
                      onChange={(e) =>
                        updateActiveObject((o) =>
                          recolorObject(o, e.target.value)
                        )
                      }
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[11px] uppercase text-zinc-700">
                      {selectedProps.fill}
                    </span>
                  </div>
                </div>
              )}

              {(selectedProps.kind === 'rect' ||
                selectedProps.kind === 'shape') && (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-zinc-600">
                      {t('properties.strokeColor')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveObject((o) => {
                          o.set({ stroke: null, strokeWidth: 0 });
                        })
                      }
                      className="text-[10px] font-semibold text-zinc-400 hover:text-orange-600"
                    >
                      {t('properties.noBorder')}
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2 py-1">
                    <input
                      type="color"
                      value={selectedProps.stroke}
                      onChange={(e) =>
                        updateActiveObject((o) => {
                          o.set('stroke', e.target.value);
                          if (!o.strokeWidth) o.set('strokeWidth', 2);
                        })
                      }
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[11px] uppercase text-zinc-700">
                      {selectedProps.strokeWidth > 0
                        ? selectedProps.stroke
                        : '—'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Border Width Slider (0 = No Border .. 16px) */}
            {(selectedProps.kind === 'rect' ||
              selectedProps.kind === 'shape') && (
              <div>
                <div className="flex justify-between text-[11px] font-bold text-zinc-600">
                  <span>{t('properties.strokeWidth')}</span>
                  <span className="font-mono">
                    {selectedProps.strokeWidth === 0
                      ? t('properties.noBorder')
                      : `${selectedProps.strokeWidth}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={selectedProps.strokeWidth}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    updateActiveObject((o) => {
                      if (w === 0) {
                        o.set({ strokeWidth: 0, stroke: null });
                      } else {
                        o.set({
                          strokeWidth: w,
                          stroke: o.stroke || selectedProps.stroke || '#18181b',
                        });
                      }
                    });
                  }}
                  className="mt-1 w-full accent-orange-500"
                />
              </div>
            )}
          </div>
        )}

        {/* Corner Radius for Rects */}
        {selectedProps.kind === 'rect' && (
          <div>
            <div className="flex justify-between text-[11px] font-bold text-zinc-600">
              <span>{t('properties.cornerRadius')}</span>
              <span className="font-mono">{selectedProps.rx}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              step={2}
              value={selectedProps.rx}
              onChange={(e) => {
                const r = Number(e.target.value);
                updateActiveObject((o) => {
                  (o as fabric.Rect).set({ rx: r, ry: r });
                });
              }}
              className="mt-1 w-full accent-orange-500"
            />
          </div>
        )}

        {/* Opacity */}
        <div>
          <div className="flex justify-between text-[11px] font-bold text-zinc-600">
            <span>{t('properties.opacity')}</span>
            <span className="font-mono">
              {Math.round(selectedProps.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={selectedProps.opacity}
            onChange={(e) =>
              updateActiveObject((o) => o.set('opacity', Number(e.target.value)))
            }
            className="mt-1 w-full accent-orange-500"
          />
        </div>

        {/* Layer Order (explicitly labeled so users know what forward/backward does) */}
        <div className="space-y-3 border-t border-orange-100 pt-3">
          <div>
            <span className="block text-[11px] font-bold text-zinc-500">
              {t('properties.layerGroup')}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateActiveObject((o) =>
                    fabricRef.current?.bringObjectForward(o)
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:border-orange-300 hover:text-orange-700"
              >
                <ArrowUpToLine className="h-3.5 w-3.5" />
                {t('properties.bringForward')}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveObject((o) =>
                    fabricRef.current?.sendObjectBackwards(o)
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:border-orange-300 hover:text-orange-700"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                {t('properties.sendBackward')}
              </button>
            </div>
          </div>

          {/* Quick Alignment (relative to QR / Workspace) */}
          <div>
            <span className="block text-[11px] font-bold text-zinc-500">
              {t('properties.alignGroup')}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={selectedProps.locked}
                onClick={() => handleAlignCenter('horizontal')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:border-orange-300 hover:text-orange-700 disabled:opacity-40"
              >
                <AlignHorizontalJustifyCenter className="h-3.5 w-3.5" />
                {t('properties.centerH')}
              </button>
              <button
                type="button"
                disabled={selectedProps.locked}
                onClick={() => handleAlignCenter('vertical')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:border-orange-300 hover:text-orange-700 disabled:opacity-40"
              >
                <AlignVerticalJustifyCenter className="h-3.5 w-3.5" />
                {t('properties.centerV')}
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-zinc-500">
              {t('properties.actionsGroup')}
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleToggleLock}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                  selectedProps.locked
                    ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-orange-300 hover:text-orange-700'
                }`}
              >
                {selectedProps.locked ? (
                  <>
                    <Unlock className="h-3.5 w-3.5" />
                    {t('properties.unlock')}
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    {t('properties.lock')}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDuplicate}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2 py-2 text-xs font-semibold text-zinc-700 hover:border-orange-300 hover:text-orange-700"
              >
                <Copy className="h-3.5 w-3.5" />
                {t('properties.duplicate')}
              </button>
              <button
                type="button"
                disabled={selectedProps.locked}
                onClick={handleDelete}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('properties.delete')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const qrDataPanelNode = (
    <div className="space-y-4">
      <QrTypeTabs
        activeType={activeType}
        onSelectType={onSelectType}
        showPromptPay={showPromptPay}
      />
      <div className="border-t border-orange-100/80 pt-4">
        <QrInputForm
          activeType={activeType}
          formState={formState}
          onChange={onFormChange}
          compact
        />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#fffcfa]"
      role="dialog"
      aria-modal="true"
      aria-label={t('title')}
    >
      {/* Floating Minimalist Top Bar (relative z-40 keeps Export dropdown cleanly above Canvas & sheets!) */}
      <header className="relative z-40 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-orange-100 bg-white/95 px-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCloseWorkspace}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('back')}</span>
          </button>

          <div className="hidden items-center gap-2 sm:flex">
            <QReatingLogo className="h-7 w-7 shrink-0" />
            <span className="text-sm font-extrabold text-zinc-900">
              <span className="text-[#FE3501]">QR</span>eating{' '}
              {t('workspaceBadge')}
            </span>
          </div>

          {/* Undo / Redo History Controls (Desktop & Mobile) */}
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-orange-100 bg-orange-50/50 p-0.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={handleUndo}
              title={t('toolbar.undo')}
              aria-label={t('toolbar.undo')}
              className="rounded-lg p-1.5 text-zinc-700 transition hover:bg-white hover:text-orange-600 disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={handleRedo}
              title={t('toolbar.redo')}
              aria-label={t('toolbar.redo')}
              className="rounded-lg p-1.5 text-zinc-700 transition hover:bg-white hover:text-orange-600 disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Top Controls: Language Switcher + Save to Account + Export Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-orange-100 bg-orange-50/60 p-0.5 text-[11px] font-bold sm:text-xs"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => handleLocaleSwitch('en')}
              className={`rounded-lg px-1.5 py-1 transition sm:px-2 ${
                locale === 'en'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-zinc-500 hover:text-orange-600'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLocaleSwitch('th')}
              className={`rounded-lg px-1.5 py-1 transition sm:px-2 ${
                locale === 'th'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-zinc-500 hover:text-orange-600'
              }`}
            >
              ไทย
            </button>
          </div>

          {/* Save QR to Account Popup Trigger */}
          <button
            type="button"
            onClick={handleOpenSaveModal}
            title={t('saveButton')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-bold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 sm:px-3"
          >
            <Bookmark className="h-4 w-4 text-orange-500" />
            <span className="hidden sm:inline">{t('saveButton')}</span>
          </button>

          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setExportMenuOpen((p) => !p)}
              className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600 disabled:opacity-60 sm:gap-1.5 sm:px-4 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span>
                {isExporting ? t('export.exporting') : t('export.button')}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform sm:h-4 sm:w-4 ${
                  exportMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

          {exportMenuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-orange-100 bg-white p-1.5 shadow-xl shadow-orange-950/10">
              <button
                type="button"
                onClick={() => handleExport('png-transparent')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-orange-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                  <FileImage className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-zinc-900">
                    {t('export.pngTransparent')}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {t('export.pngTransparentDesc')}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExport('png-white')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-orange-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                  <ImageIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-zinc-900">
                    {t('export.pngWhite')}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {t('export.pngWhiteDesc')}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExport('pdf')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-orange-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-zinc-900">
                    {t('export.pdf')}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {t('export.pdfDesc')}
                  </span>
                </span>
              </button>
            </div>
          )}
        </div>
        </div>
      </header>

      {/* Main 3-Zone Workspace Body */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        {/* DESKTOP LEFT PANEL: Creative Studio Sidebar (Elements / Templates / Properties) */}
        <aside className="hidden w-[335px] shrink-0 flex-col border-r border-orange-100 bg-white lg:flex xl:w-[375px]">
          <div className="grid grid-cols-3 gap-1.5 border-b border-orange-100 bg-orange-50/40 p-2.5">
            {(
              [
                { id: 'elements', icon: Type, label: t('tabs.elements') },
                {
                  id: 'templates',
                  icon: LayoutTemplate,
                  label: t('tabs.templates'),
                },
                { id: 'properties', icon: Sliders, label: t('tabs.properties') },
              ] as const
            ).map(({ id, icon: Icon, label }) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLeftTab(id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-bold transition ${
                    active
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-zinc-600 hover:bg-white hover:text-orange-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-5 no-scrollbar">
            {leftTab === 'elements' && renderElementsPanel()}
            {leftTab === 'templates' && renderTemplatesPanel()}
            {leftTab === 'properties' && renderPropertiesPanel()}
          </div>
        </aside>

        {/* CENTER ZONE: Open Freeform Dot-Grid Fabric.js Canvas (NO fixed paper frame!) */}
        <div
          ref={containerRef}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
          className="relative min-h-0 flex-1 overflow-hidden"
          style={{
            backgroundColor: '#fffcfa',
            backgroundImage:
              'radial-gradient(rgba(249, 115, 22, 0.22) 1.25px, transparent 1.25px)',
            backgroundSize: '20px 20px',
          }}
        >
          <canvas ref={canvasElRef} className="block h-full w-full" />

          {/* Floating Selection Action Pill (Top-Left so it NEVER overlaps the Top-Right Layers menu!) */}
          {selectedProps && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute left-3 top-3 z-20 flex max-w-[calc(100%-6.5rem)] flex-wrap items-center gap-1 rounded-full border border-orange-200 bg-white/95 p-1 shadow-lg shadow-orange-950/10 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={handleOpenEditFromSelection}
                className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{t('toolbar.editSelected')}</span>
              </button>

              {selectedProps.hasEditablePhoto && (
                <button
                  type="button"
                  onClick={handleOpenCropModal}
                  className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
                >
                  <Crop className="h-3.5 w-3.5" />
                  <span>{t('toolbar.cropPhoto')}</span>
                </button>
              )}

              {/* Icon-only Lock / Unlock Toggle (always visible, no text!) */}
              <button
                type="button"
                onClick={handleToggleLock}
                title={
                  selectedProps.locked
                    ? t('properties.unlock')
                    : t('properties.lock')
                }
                aria-label={
                  selectedProps.locked
                    ? t('properties.unlock')
                    : t('properties.lock')
                }
                aria-pressed={selectedProps.locked}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                  selectedProps.locked
                    ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                {selectedProps.locked ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Unlock className="h-3.5 w-3.5" />
                )}
              </button>

              {overlappingCount > 1 && (
                <button
                  type="button"
                  onClick={handleSelectBehind}
                  title={t('toolbar.selectBehind')}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                >
                  <Layers className="h-3.5 w-3.5 text-orange-500" />
                  <span className="truncate">
                    {t('toolbar.selectBehind')} ({overlappingCount})
                  </span>
                </button>
              )}

              {/* Canva-style 3-Dot More Actions Button */}
              <button
                type="button"
                onClick={() =>
                  setContextMenu((prev) =>
                    prev?.anchor === 'floating'
                      ? null
                      : { x: 0, y: 0, anchor: 'floating' }
                  )
                }
                title={t('toolbar.moreActions')}
                aria-label={t('toolbar.moreActions')}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                  contextMenu?.anchor === 'floating'
                    ? 'border-orange-500 bg-orange-50 text-orange-600'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Canva-style Floating Quick-Action Context Menu (3-Dot button OR Desktop Right-Click!) */}
          {contextMenu && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              style={
                contextMenu.anchor === 'cursor'
                  ? { left: contextMenu.x, top: contextMenu.y }
                  : undefined
              }
              className={`z-30 w-52 overflow-hidden rounded-2xl border border-orange-200 bg-white p-1.5 shadow-2xl shadow-zinc-950/15 ${
                contextMenu.anchor === 'cursor'
                  ? 'absolute'
                  : 'absolute left-3 top-14'
              }`}
            >
              {selectedProps && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyActive();
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                      {t('toolbar.copy')}
                    </span>
                    <span className="hidden font-mono text-[10px] text-zinc-400 sm:inline">
                      Ctrl+C
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void handleDuplicate();
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Copy className="h-3.5 w-3.5 text-orange-500" />
                      {t('properties.duplicate')}
                    </span>
                    <span className="hidden font-mono text-[10px] text-zinc-400 sm:inline">
                      Ctrl+D
                    </span>
                  </button>
                </>
              )}

              {hasClipboard && (
                <button
                  type="button"
                  onClick={() => {
                    void handlePasteClipboard();
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                >
                  <span className="inline-flex items-center gap-2">
                    <ClipboardPaste className="h-3.5 w-3.5 text-zinc-400" />
                    {t('toolbar.paste')}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    Ctrl+V
                  </span>
                </button>
              )}

              {selectedProps && (
                <>
                  <div className="my-1 h-px bg-orange-100/80" />

                  <button
                    type="button"
                    onClick={() => {
                      updateActiveObject((o) =>
                        fabricRef.current?.bringObjectForward(o)
                      );
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                  >
                    <ArrowUpToLine className="h-3.5 w-3.5 text-zinc-400" />
                    {t('properties.bringForward')}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateActiveObject((o) =>
                        fabricRef.current?.sendObjectBackwards(o)
                      );
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5 text-zinc-400" />
                    {t('properties.sendBackward')}
                  </button>

                  {!selectedProps.locked && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          handleAlignCenter('horizontal');
                          setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                      >
                        <AlignHorizontalJustifyCenter className="h-3.5 w-3.5 text-zinc-400" />
                        {t('properties.centerH')}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          handleAlignCenter('vertical');
                          setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                      >
                        <AlignVerticalJustifyCenter className="h-3.5 w-3.5 text-zinc-400" />
                        {t('properties.centerV')}
                      </button>
                    </>
                  )}

                  <div className="my-1 h-px bg-orange-100/80" />

                  <button
                    type="button"
                    onClick={() => {
                      handleToggleLock();
                      setContextMenu(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-700"
                  >
                    {selectedProps.locked ? (
                      <>
                        <Unlock className="h-3.5 w-3.5 text-orange-500" />
                        {t('properties.unlock')}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 text-zinc-400" />
                        {t('properties.lock')}
                      </>
                    )}
                  </button>

                  {!selectedProps.isQr && !selectedProps.locked && (
                    <button
                      type="button"
                      onClick={() => {
                        handleDelete();
                        setContextMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('properties.delete')}
                      </span>
                      <span className="font-mono text-[10px] text-red-400">
                        Del
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Top-Right Floating Layers Button & Popover (Select any buried/locked element!) */}
          <div className="absolute right-3 top-3 z-20" data-layers-ver={layersVersion}>
            <button
              type="button"
              onClick={() => setLayersOpen((p) => !p)}
              title={t('toolbar.layers')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-md shadow-orange-950/5 backdrop-blur-md transition ${
                layersOpen
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-orange-100 bg-white/95 text-zinc-700 hover:border-orange-300 hover:text-orange-700'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('toolbar.layers')}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                  layersOpen
                    ? 'bg-white/25 text-white'
                    : 'bg-orange-100 text-orange-700'
                }`}
              >
                {fabricRef.current?.getObjects().length ?? 0}
              </span>
            </button>

            {layersOpen && (
              <div className="mt-2 w-64 overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-2xl shadow-zinc-950/15">
                <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/50 px-3.5 py-2.5">
                  <span className="text-xs font-extrabold text-zinc-900">
                    {t('toolbar.layersTitle')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLayersOpen(false)}
                    aria-label="Close"
                    className="rounded-lg p-1 text-zinc-400 hover:bg-orange-100 hover:text-orange-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="max-h-72 space-y-1 overflow-y-auto p-2">
                  {(() => {
                    const allObjs = [...(fabricRef.current?.getObjects() ?? [])].reverse();
                    return allObjs.map((obj, revIdx) => {
                      const wObj = obj as WorkspaceFabricObject;
                      const isActive =
                        fabricRef.current?.getActiveObject() === obj;
                      const isLocked = Boolean(
                        obj.lockMovementX && obj.lockMovementY
                      );
                      const isQr = wObj.qrObjectId === LIVE_QR_OBJECT_ID;
                      const label = getLayerDisplayLabel(wObj, isThai);
                      const isTop = revIdx === 0;
                      const isBottom = revIdx === allObjs.length - 1;

                      const isDragging = dragLayerIdx === revIdx;
                      const isDragOver =
                        dragOverLayerIdx === revIdx &&
                        dragLayerIdx !== null &&
                        dragLayerIdx !== revIdx;

                      return (
                        <div
                          key={`${revIdx}-${wObj.qrObjectId ?? obj.type ?? 'obj'}`}
                          draggable
                          onDragStart={(e) => {
                            setDragLayerIdx(revIdx);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverLayerIdx !== revIdx) {
                              setDragOverLayerIdx(revIdx);
                            }
                          }}
                          onDragEnd={() => {
                            setDragLayerIdx(null);
                            setDragOverLayerIdx(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const canvas = fabricRef.current;
                            if (
                              !canvas ||
                              dragLayerIdx === null ||
                              dragLayerIdx === revIdx
                            ) {
                              setDragLayerIdx(null);
                              setDragOverLayerIdx(null);
                              return;
                            }
                            const objs = canvas.getObjects();
                            const fromFabricIdx = objs.length - 1 - dragLayerIdx;
                            const toFabricIdx = objs.length - 1 - revIdx;
                            const draggedObj = objs[fromFabricIdx];
                            if (draggedObj) {
                              canvas.moveObjectTo(draggedObj, toFabricIdx);
                              canvas.requestRenderAll();
                              pushHistory(canvas);
                              bumpLayers();
                            }
                            setDragLayerIdx(null);
                            setDragOverLayerIdx(null);
                          }}
                          onClick={() => {
                            const canvas = fabricRef.current;
                            if (!canvas) return;
                            canvas.setActiveObject(obj);
                            canvas.requestRenderAll();
                            syncSelectionState(canvas);
                          }}
                          className={`flex cursor-grab items-center justify-between gap-1.5 rounded-xl border px-2 py-2 text-xs transition active:cursor-grabbing ${
                            isDragging
                              ? 'opacity-45'
                              : isDragOver
                                ? 'border-orange-500 bg-orange-50/80 ring-2 ring-orange-400/40'
                                : isActive
                                  ? 'border-orange-400 bg-orange-50 font-bold text-orange-800'
                                  : 'border-transparent bg-zinc-50/70 font-medium text-zinc-700 hover:border-orange-200 hover:bg-orange-50/40'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                            {isQr ? (
                              <QrCode className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                            ) : (
                              <Layers className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                            )}
                            <span className="truncate">{label}</span>
                          </span>

                          <div
                            className="flex shrink-0 items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Move Layer Up (Bring Forward) */}
                            <button
                              type="button"
                              disabled={isTop}
                              title={t('properties.bringForward')}
                              aria-label={t('properties.bringForward')}
                              onClick={() => {
                                const canvas = fabricRef.current;
                                if (!canvas) return;
                                canvas.bringObjectForward(obj);
                                canvas.requestRenderAll();
                                pushHistory(canvas);
                                bumpLayers();
                              }}
                              className="rounded-lg p-1 text-zinc-500 transition hover:bg-white hover:text-orange-600 disabled:opacity-25"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>

                            {/* Move Layer Down (Send Backward) */}
                            <button
                              type="button"
                              disabled={isBottom}
                              title={t('properties.sendBackward')}
                              aria-label={t('properties.sendBackward')}
                              onClick={() => {
                                const canvas = fabricRef.current;
                                if (!canvas) return;
                                canvas.sendObjectBackwards(obj);
                                canvas.requestRenderAll();
                                pushHistory(canvas);
                                bumpLayers();
                              }}
                              className="rounded-lg p-1 text-zinc-500 transition hover:bg-white hover:text-orange-600 disabled:opacity-25"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              title={
                                isLocked
                                  ? t('properties.unlock')
                                  : t('properties.lock')
                              }
                              onClick={() => {
                                const canvas = fabricRef.current;
                                if (!canvas) return;
                                canvas.setActiveObject(obj);
                                handleToggleLock();
                                bumpLayers();
                              }}
                              className={`rounded-lg p-1 transition ${
                                isLocked
                                  ? 'bg-orange-500 text-white'
                                  : 'text-zinc-400 hover:bg-white hover:text-orange-600'
                              }`}
                            >
                              {isLocked ? (
                                <Lock className="h-3 w-3" />
                              ) : (
                                <Unlock className="h-3 w-3" />
                              )}
                            </button>
                            {!isQr && !isLocked && (
                              <button
                                type="button"
                                title={t('properties.delete')}
                                onClick={() => {
                                  const canvas = fabricRef.current;
                                  if (!canvas) return;
                                  canvas.remove(obj);
                                  canvas.discardActiveObject();
                                  canvas.requestRenderAll();
                                  setSelectedProps(null);
                                  pushHistory(canvas);
                                  bumpLayers();
                                }}
                                className="rounded-lg p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Floating Zoom & Pan Control Pill (Desktop & Mobile) */}
          <div className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-0.5 rounded-full border border-orange-100 bg-white/95 p-1 shadow-md shadow-orange-950/5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setIsPanMode((p) => !p)}
              title={t('toolbar.panTool')}
              aria-label={t('toolbar.panTool')}
              aria-pressed={isPanMode}
              className={`rounded-full p-1.5 transition ${
                isPanMode
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-orange-50 hover:text-orange-600'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-orange-100" />

            <button
              type="button"
              onClick={() =>
                applyZoom((fabricRef.current?.getZoom() ?? 1) - 0.15)
              }
              title={t('toolbar.zoomOut')}
              aria-label={t('toolbar.zoomOut')}
              className="rounded-full p-1.5 text-zinc-600 transition hover:bg-orange-50 hover:text-orange-600"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleResetZoom}
              title={t('toolbar.resetZoom')}
              className="min-w-[44px] rounded-full px-1.5 py-1 text-center font-mono text-[11px] font-bold text-zinc-800 transition hover:bg-orange-50 hover:text-orange-600"
            >
              {zoomPercent}%
            </button>

            <button
              type="button"
              onClick={() =>
                applyZoom((fabricRef.current?.getZoom() ?? 1) + 0.15)
              }
              title={t('toolbar.zoomIn')}
              aria-label={t('toolbar.zoomIn')}
              className="rounded-full p-1.5 text-zinc-600 transition hover:bg-orange-50 hover:text-orange-600"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-orange-100" />

            <button
              type="button"
              onClick={handleFitToScreen}
              title={t('toolbar.fitScreen')}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-zinc-700 transition hover:bg-orange-50 hover:text-orange-600"
            >
              <Maximize2 className="h-3 w-3" />
              <span>{t('toolbar.fitScreen')}</span>
            </button>
          </div>

          {/* Subtle floating hint pill (desktop wide only so it never overlaps Zoom bar) */}
          <div className="pointer-events-none absolute bottom-3 right-3 hidden rounded-full border border-orange-100 bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold text-zinc-500 shadow-sm backdrop-blur-sm xl:block">
            {t('canvasHint')}
          </div>
        </div>

        {/* DESKTOP RIGHT RAIL: Preserved Vertical QR Customization Bar (Data + Style, tweaks live QR only!) */}
        <div className="hidden shrink-0 items-start border-l border-orange-100 bg-[#fffcfa] p-3 lg:flex">
          <CustomizationDock
            variant="desktop"
            activeTab={qrDockTab}
            onSelectTab={setQrDockTab}
            style={styleConfig}
            onChange={onStyleChange}
            onReset={onResetStyle}
            activeTemplateId={activeTemplateId}
            onApplyTemplate={onApplyQrTemplate}
            hideTemplatesTab
            qrDataPanel={qrDataPanelNode}
          />
        </div>
      </div>

      {/* MOBILE BOTTOM DOCK: Preserved Bottom Anchor (Adjust QR | Elements | Templates | Edit) */}
      <div className="relative shrink-0 border-t border-orange-100 bg-white px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'qr', icon: QrCode, label: t('mobileDock.qr') },
              { id: 'elements', icon: Shapes, label: t('tabs.elements') },
              {
                id: 'templates',
                icon: LayoutTemplate,
                label: t('tabs.templates'),
              },
              { id: 'properties', icon: Sliders, label: t('mobileDock.edit') },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = mobileDockTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() =>
                  setMobileDockTab((prev) => (prev === id ? null : id))
                }
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-bold transition ${
                  active
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'bg-orange-50/40 text-zinc-700 hover:bg-orange-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Mobile Bottom Sheet */}
        {mobileDockTab && (
          <div className="fixed inset-x-0 bottom-[66px] z-40 flex max-h-[52dvh] flex-col overflow-hidden rounded-t-3xl border-t border-orange-200 bg-white shadow-[0_-14px_36px_rgba(0,0,0,0.14)]">
            <div className="flex shrink-0 items-center justify-between border-b border-orange-100 bg-orange-50/40 px-4 py-2.5">
              <span className="text-xs font-extrabold text-zinc-900">
                {mobileDockTab === 'qr'
                  ? t('mobileDock.qr')
                  : mobileDockTab === 'elements'
                    ? t('tabs.elements')
                    : mobileDockTab === 'templates'
                      ? t('tabs.templates')
                      : t('mobileDock.edit')}
              </span>
              <button
                type="button"
                onClick={() => setMobileDockTab(null)}
                aria-label="Close"
                className="rounded-lg p-1 text-zinc-500 hover:bg-orange-100 hover:text-orange-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {mobileDockTab === 'qr' && (
                <CustomizationDock
                  variant="mobile"
                  activeTab={qrDockTab}
                  onSelectTab={setQrDockTab}
                  style={styleConfig}
                  onChange={onStyleChange}
                  onReset={onResetStyle}
                  activeTemplateId={activeTemplateId}
                  onApplyTemplate={onApplyQrTemplate}
                  hideTemplatesTab
                  qrDataPanel={qrDataPanelNode}
                />
              )}
              {mobileDockTab === 'elements' && renderElementsPanel()}
              {mobileDockTab === 'templates' && renderTemplatesPanel()}
              {mobileDockTab === 'properties' && renderPropertiesPanel()}
            </div>
          </div>
        )}
      </div>

      {/* POPUP: Save QR to Account with Editable Name */}
      {saveModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSaveModalOpen(false)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/40 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Bookmark className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-extrabold text-zinc-900">
                  {t('saveModal.title')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-zinc-500 transition hover:bg-orange-100 hover:text-orange-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleConfirmSave();
              }}
              className="space-y-4 p-5"
            >
              <div>
                <label className="block text-xs font-bold text-zinc-700">
                  {t('saveModal.nameLabel')}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  autoFocus
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder={t('saveModal.namePlaceholder')}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
                />
                {!isLoggedIn && (
                  <p className="mt-2 text-[11px] font-medium text-orange-600">
                    {t('saveModal.loginHint')}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-600 transition hover:bg-zinc-50"
                >
                  {t('saveModal.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingQr || saveSuccess}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-sm transition ${
                    saveSuccess
                      ? 'bg-emerald-500'
                      : 'bg-orange-500 hover:bg-orange-600 disabled:opacity-60'
                  }`}
                >
                  {saveSuccess ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{t('saveModal.saved')}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      <span>
                        {isSavingQr
                          ? t('saveModal.saving')
                          : t('saveModal.saveAction')}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile-Camera-Style Interactive Photo Crop Popup */}
      {cropModalData && (
        <PhotoCropModal
          isOpen
          photoSrc={cropModalData.photoSrc}
          initialState={cropModalData.initialState}
          onCancel={() => setCropModalData(null)}
          onApply={(nextState, nextSrc) =>
            void handleApplyCropModal(nextState, nextSrc)
          }
        />
      )}

      {/* Post-Download Monetization Modal (same popup as QR Generator page!) */}
      <PostDownloadModal
        isOpen={downloadModalOpen}
        format={activeExportFormat}
        qrType={activeType}
        exportResult={
          exportResult
            ? {
                blobUrl: exportResult.blobUrl,
                filename: exportResult.filename,
              }
            : null
        }
        onClose={() => setDownloadModalOpen(false)}
      />
    </div>
  );
}
