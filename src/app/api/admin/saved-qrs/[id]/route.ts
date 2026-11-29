import { NextRequest, NextResponse } from 'next/server';
import {
  getSupabaseAdminClient,
  verifyAdminRequest,
} from '@/features/admin/adminAuth';
import { adminDeleteLocalSavedQr } from '@/features/auth/userStore';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authCheck = await verifyAdminRequest();
  if (!authCheck.isAuthenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!authCheck.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const { isConfigured } = getSupabaseConfig();
  const adminClient = getSupabaseAdminClient();

  if (isConfigured && adminClient) {
    const { error } = await adminClient.from('saved_qrs').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (isConfigured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('saved_qrs').delete().eq('id', id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }
  }

  adminDeleteLocalSavedQr(id);
  return NextResponse.json({ ok: true });
}
