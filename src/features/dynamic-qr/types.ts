export interface DynamicQrItem {
  id: string;
  userId: string;
  slug: string;
  label: string;
  targetUrl: string;
  isActive: boolean;
  scanCount: number;
  lastScannedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ScanDeviceType = 'mobile' | 'desktop' | 'tablet';

export interface DynamicQrScanLog {
  id: string;
  qrId: string;
  deviceType: ScanDeviceType;
  browser: string;
  country: string | null;
  scannedAt: string;
}

export interface DynamicQrDetailPayload {
  item: DynamicQrItem;
  stats: {
    scansLast7Days: number;
    dailyScans: Array<{ date: string; label: string; count: number }>;
    deviceBreakdown: Array<{
      device: ScanDeviceType;
      count: number;
      percentage: number;
    }>;
  };
  recentScans: DynamicQrScanLog[];
}
