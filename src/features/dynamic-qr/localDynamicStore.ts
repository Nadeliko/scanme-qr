import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  DynamicQrItem,
  DynamicQrScanLog,
  ScanDeviceType,
} from './types';

const DATA_DIR = path.join(process.cwd(), '.data');
const FILE_PATH = path.join(DATA_DIR, 'dynamic-qrs.json');
const SCANS_PATH = path.join(DATA_DIR, 'dynamic-qr-scans.json');

function readAll(): DynamicQrItem[] {
  if (!fs.existsSync(FILE_PATH)) return [];
  try {
    const raw = fs.readFileSync(FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as DynamicQrItem[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: DynamicQrItem[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(FILE_PATH, JSON.stringify(items, null, 2), 'utf8');
}

export function generateShortSlug(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(7);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function normalizeTargetUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function listAllLocalDynamicQrs(): DynamicQrItem[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function listLocalDynamicQrs(userId: string): DynamicQrItem[] {
  return readAll()
    .filter((i) => i.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createLocalDynamicQr(input: {
  userId: string;
  label: string;
  targetUrl: string;
}): DynamicQrItem {
  const all = readAll();
  let slug = generateShortSlug();
  while (all.some((i) => i.slug === slug)) {
    slug = generateShortSlug();
  }
  const now = new Date().toISOString();
  const item: DynamicQrItem = {
    id: crypto.randomUUID(),
    userId: input.userId,
    slug,
    label: input.label,
    targetUrl: input.targetUrl,
    isActive: true,
    scanCount: 0,
    lastScannedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(item);
  writeAll(all);
  return item;
}

export function updateLocalDynamicQr(
  userId: string,
  id: string,
  patch: { label?: string; targetUrl?: string; isActive?: boolean }
): DynamicQrItem | null {
  const all = readAll();
  const idx = all.findIndex((i) => i.id === id && i.userId === userId);
  if (idx === -1) return null;

  const updated: DynamicQrItem = {
    ...all[idx],
    ...(patch.label !== undefined ? { label: patch.label } : {}),
    ...(patch.targetUrl !== undefined ? { targetUrl: patch.targetUrl } : {}),
    ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  writeAll(all);
  return updated;
}

export function deleteLocalDynamicQr(userId: string, id: string): boolean {
  const all = readAll();
  const next = all.filter((i) => !(i.id === id && i.userId === userId));
  if (next.length === all.length) return false;
  writeAll(next);
  return true;
}

export function findLocalDynamicQrById(
  userId: string,
  id: string
): DynamicQrItem | null {
  return readAll().find((i) => i.id === id && i.userId === userId) ?? null;
}

export function appendLocalDynamicScan(input: {
  qrId: string;
  deviceType: ScanDeviceType;
  browser: string;
  country: string | null;
}): DynamicQrScanLog {
  const existing = listLocalDynamicScans(input.qrId, true);
  const record: DynamicQrScanLog = {
    id: crypto.randomUUID(),
    qrId: input.qrId,
    deviceType: input.deviceType,
    browser: input.browser,
    country: input.country,
    scannedAt: new Date().toISOString(),
  };
  existing.unshift(record);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(
    SCANS_PATH,
    JSON.stringify(existing.slice(0, 5000), null, 2),
    'utf8'
  );
  return record;
}

export function listLocalDynamicScans(
  qrId: string,
  allRecords = false
): DynamicQrScanLog[] {
  if (!fs.existsSync(SCANS_PATH)) return [];
  try {
    const raw = fs.readFileSync(SCANS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed) ? (parsed as DynamicQrScanLog[]) : [];
    return allRecords ? list : list.filter((s) => s.qrId === qrId);
  } catch {
    return [];
  }
}

export function findAndIncrementLocalDynamicQrBySlug(
  slug: string
): DynamicQrItem | null {
  const all = readAll();
  const idx = all.findIndex((i) => i.slug === slug);
  if (idx === -1) return null;

  const item = all[idx];
  if (!item.isActive) return item;

  const updated: DynamicQrItem = {
    ...item,
    scanCount: item.scanCount + 1,
    lastScannedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  writeAll(all);
  return updated;
}
