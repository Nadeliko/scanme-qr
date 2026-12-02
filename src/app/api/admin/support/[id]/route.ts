import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/features/admin/adminAuth';
import {
  mapSupportTicketRow,
  SUPPORT_STATUSES,
  type SupportTicketRow,
  type SupportTicketStatus,
} from '@/features/support/types';
import { getSupabaseConfig } from '@/lib/supabase/config';

function getServiceClient() {
  const { url } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const check = await verifyAdminRequest();
  if (!check.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: 'Service role not configured' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    status?: string;
    adminReply?: string;
  };

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (
    typeof body.status === 'string' &&
    SUPPORT_STATUSES.includes(body.status as SupportTicketStatus)
  ) {
    patch.status = body.status;
  }

  if (typeof body.adminReply === 'string') {
    patch.admin_reply = body.adminReply.trim().slice(0, 3000);
  }

  const { data, error } = await service
    .from('support_tickets')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? 'Update failed' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ticket: mapSupportTicketRow(data as SupportTicketRow),
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const check = await verifyAdminRequest();
  if (!check.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: 'Service role not configured' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const { error } = await service
    .from('support_tickets')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
