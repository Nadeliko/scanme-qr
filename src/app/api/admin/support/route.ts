import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/features/admin/adminAuth';
import {
  mapSupportTicketRow,
  type SupportTicketRow,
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

export async function GET() {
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

  const { data, error } = await service
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json(
      { tickets: [], tableMissing: true, error: error.message },
      { status: 200 }
    );
  }

  const tickets = ((data ?? []) as SupportTicketRow[]).map(mapSupportTicketRow);
  const counts = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
  };

  return NextResponse.json({ tickets, counts, tableMissing: false });
}
