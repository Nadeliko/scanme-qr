import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type AnalyticsEventType =
  | 'page_view'
  | 'qr_download'
  | 'qr_scan'
  | 'prank_start'
  | 'prank_fail'
  | 'prank_win'
  | 'prank_stage_start'
  | 'prank_stage_win';

export interface AnalyticsEventRecord {
  id: string;
  event_type: AnalyticsEventType;
  qr_type: string | null;
  format: string | null;
  is_image_qr: boolean;
  is_member: boolean;
  locale: string | null;
  country: string | null;
  path: string | null;
  created_at: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const ANALYTICS_PATH = path.join(DATA_DIR, 'analytics.json');
const MAX_LOCAL_EVENTS = 5000;

export function appendLocalAnalyticsEvent(
  event: Omit<AnalyticsEventRecord, 'id' | 'created_at'>
): AnalyticsEventRecord {
  const existing = readLocalAnalyticsEvents();
  const record: AnalyticsEventRecord = {
    ...event,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };

  existing.unshift(record);
  const trimmed = existing.slice(0, MAX_LOCAL_EVENTS);

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(ANALYTICS_PATH, JSON.stringify(trimmed), 'utf8');
  return record;
}

export function readLocalAnalyticsEvents(): AnalyticsEventRecord[] {
  if (!fs.existsSync(ANALYTICS_PATH)) return [];
  try {
    const raw = fs.readFileSync(ANALYTICS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AnalyticsEventRecord[]) : [];
  } catch {
    return [];
  }
}
