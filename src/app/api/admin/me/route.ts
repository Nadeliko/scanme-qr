import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/features/admin/adminAuth';

export async function GET() {
  const check = await verifyAdminRequest();
  return NextResponse.json({
    isAdmin: check.isAdmin,
    email: check.email,
  });
}
