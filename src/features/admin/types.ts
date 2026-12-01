import type { QrContentType } from '@/features/qr-generator/types';

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  provider: string;
  createdAt: string;
  lastSignInAt: string | null;
  qrCount: number;
  isAdmin: boolean;
}

export interface AdminQrRow {
  id: string;
  userId: string;
  ownerEmail: string;
  label: string;
  type: QrContentType;
  payload: string;
  createdAt: string;
}

export interface AdminDynamicQrRow {
  id: string;
  userId: string;
  ownerEmail: string;
  slug: string;
  label: string;
  targetUrl: string;
  isActive: boolean;
  scanCount: number;
  lastScannedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTypeStat {
  type: QrContentType;
  count: number;
  percentage: number;
}

export interface AdminDailyStat {
  date: string; // YYYY-MM-DD
  label: string; // e.g. 29/11
  views: number;
  downloads: number;
  scans: number;
}

export interface AdminFormatStat {
  format: 'png' | 'svg' | 'pdf';
  count: number;
  percentage: number;
}

export interface AdminPrankGameStat {
  gameId: string;
  plays: number;
  wins: number;
  fails: number;
}

export interface AdminPrankDailyStat {
  date: string;
  label: string;
  plays: number;
  wins: number;
}

export interface AdminPrankEventRow {
  id: string;
  eventType:
    | 'prank_start'
    | 'prank_fail'
    | 'prank_win'
    | 'prank_stage_start'
    | 'prank_stage_win';
  gameId: string;
  detail: string | null;
  country: string | null;
  locale: string | null;
  createdAt: string;
}

export interface AdminPrankStats {
  prankDownloads: number;
  totalPlays: number;
  totalWins: number;
  totalFails: number;
  winRate: number;
  avgFailsPerPlay: number;
  dailyPrank: AdminPrankDailyStat[];
  gameBreakdown: AdminPrankGameStat[];
  recentEvents: AdminPrankEventRow[];
}

export interface AdminOverviewPayload {
  summary: {
    totalUsers: number;
    totalSavedQrs: number;
    totalDynamicQrs: number;
    totalDynamicScans: number;
    totalPageViews: number;
    totalDownloads: number;
    guestDownloads: number;
    memberDownloads: number;
    totalScans: number;
    imageQrDownloads: number;
    topType: QrContentType | null;
  };
  typeBreakdown: AdminTypeStat[];
  formatBreakdown: AdminFormatStat[];
  dailyActivity: AdminDailyStat[];
  prankStats: AdminPrankStats;
  users: AdminUserRow[];
  recentQrs: AdminQrRow[];
  dynamicQrs: AdminDynamicQrRow[];
  system: {
    supabaseConnected: boolean;
    serviceRoleConfigured: boolean;
    analyticsStorage: 'supabase' | 'local';
    dynamicStorage: 'supabase' | 'local';
    adminCount: number;
    dynamicQrEnabled: boolean;
    qrChainEnabled: boolean;
  };
}
