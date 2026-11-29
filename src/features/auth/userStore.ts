import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { PublicUser, SavedQrItem, StoredUser } from './types';

interface StoreSchema {
  users: StoredUser[];
  savedQrs: SavedQrItem[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function ensureStore(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: StoreSchema = { users: [], savedQrs: [] };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      savedQrs: Array.isArray(parsed.savedQrs) ? parsed.savedQrs : [],
    };
  } catch {
    return { users: [], savedQrs: [] };
  }
}

function saveStore(data: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  const store = ensureStore();
  return store.users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): StoredUser | undefined {
  const store = ensureStore();
  return store.users.find((u) => u.id === id);
}

export function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): StoredUser {
  const store = ensureStore();
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: input.passwordHash,
    passwordSalt: input.passwordSalt,
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  saveStore(store);
  return user;
}

export function listSavedQrsForUser(userId: string): SavedQrItem[] {
  const store = ensureStore();
  return store.savedQrs
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addSavedQrForUser(
  item: Omit<SavedQrItem, 'id' | 'createdAt'>
): SavedQrItem {
  const store = ensureStore();
  const saved: SavedQrItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.savedQrs.unshift(saved);
  saveStore(store);
  return saved;
}

export function deleteSavedQrForUser(userId: string, qrId: string): boolean {
  const store = ensureStore();
  const prevLen = store.savedQrs.length;
  store.savedQrs = store.savedQrs.filter(
    (item) => !(item.id === qrId && item.userId === userId)
  );
  if (store.savedQrs.length === prevLen) return false;
  saveStore(store);
  return true;
}

export function listAllLocalUsers(): PublicUser[] {
  const store = ensureStore();
  return store.users.map(toPublicUser);
}

export function listAllLocalSavedQrs(): SavedQrItem[] {
  const store = ensureStore();
  return [...store.savedQrs].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export function adminDeleteLocalSavedQr(qrId: string): boolean {
  const store = ensureStore();
  const prevLen = store.savedQrs.length;
  store.savedQrs = store.savedQrs.filter((item) => item.id !== qrId);
  if (store.savedQrs.length === prevLen) return false;
  saveStore(store);
  return true;
}
