import type { QrContentType, QrStyleConfig } from '@/features/qr-generator/types';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface SavedQrItem {
  id: string;
  userId: string;
  label: string;
  mode?: 'static' | 'dynamic';
  type: QrContentType;
  payload: string;
  style: QrStyleConfig;
  createdAt: string;
}
