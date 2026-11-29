import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/features/auth/session';
import { findUserById, toPublicUser } from '@/features/auth/userStore';

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ user: null });
  }

  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({ user: toPublicUser(user) });
}
