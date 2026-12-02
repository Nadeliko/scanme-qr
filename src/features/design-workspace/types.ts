export type WorkspaceSidebarTab = 'elements' | 'templates' | 'properties';
export type MobileDockTab = 'qr' | 'elements' | 'templates' | 'properties';

export type ModularTemplateCategory =
  | 'all'
  | 'cafe'
  | 'payment'
  | 'social'
  | 'business';

export type ModularTemplateId =
  | 'qr-only'
  | 'minimal-card'
  | 'cafe-wifi'
  | 'restaurant-menu'
  | 'coffee-craft'
  | 'hotel-wifi'
  | 'payment-standee'
  | 'promptpay-gold'
  | 'tip-jar'
  | 'delivery-order'
  | 'social-promo'
  | 'line-oa'
  | 'ig-follow'
  | 'google-review'
  | 'flash-sale'
  | 'business-card'
  | 'event-pass';

export type WorkspaceFontFamily = 'Prompt' | 'Kanit' | 'Sarabun' | 'Inter';

export const WORKSPACE_FONTS: Array<{
  id: WorkspaceFontFamily;
  label: string;
}> = [
  { id: 'Prompt', label: 'Prompt' },
  { id: 'Kanit', label: 'Kanit' },
  { id: 'Sarabun', label: 'Sarabun' },
  { id: 'Inter', label: 'Inter' },
];

export const LIVE_QR_OBJECT_ID = 'live-qr-object';

export const SERIALIZED_CUSTOM_PROPS = [
  'qrObjectId',
  'photoSrc',
  'photoFrameEmpty',
  'photoCrop',
  'lockMovementX',
  'lockMovementY',
  'lockScalingX',
  'lockScalingY',
  'lockRotation',
  'hasControls',
] as const;

export type PhotoFrameShape =
  | 'none'
  | 'rounded'
  | 'circle'
  | 'arch'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'pill';

export type PhotoCropAspect = 'auto' | '1:1' | '4:3' | '3:4' | '16:9';

export interface PhotoFrameState {
  shape: PhotoFrameShape;
  aspect: PhotoCropAspect;
  zoom: number;
  panX: number;
  panY: number;
}

export interface SelectedObjectProps {
  isQr: boolean;
  kind: 'text' | 'rect' | 'shape' | 'svg' | 'image';
  fill: string;
  stroke: string;
  strokeWidth: number;
  rx: number;
  opacity: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  textAlign: string;
  photoFrameEmpty?: boolean;
  photoCrop?: PhotoFrameState;
  hasEditablePhoto?: boolean;
  locked?: boolean;
}
