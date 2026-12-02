import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
  mapSupportTicketRow,
  SUPPORT_CATEGORIES,
  type SupportCategory,
  type SupportTicketRow,
} from '@/features/support/types';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

function getServiceClient() {
  const { url } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function generateTicketCode(): string {
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `QR-${hex}`;
}

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ tickets: [] });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ tickets: [] });
  }

  const service = getServiceClient();
  const client = service ?? supabase;
  const { data, error } = await client
    .from('support_tickets')
    .select('*')
    .or(
      user.email
        ? `user_id.eq.${user.id},email.eq.${user.email.toLowerCase()}`
        : `user_id.eq.${user.id}`
    )
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ tickets: [], error: error.message }, { status: 200 });
  }

  const tickets = ((data ?? []) as SupportTicketRow[]).map(mapSupportTicketRow);
  return NextResponse.json({ tickets });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      category?: string;
      subject?: string;
      message?: string;
      pageUrl?: string;
      locale?: string;
      attachments?: unknown;
    };

    const email = String(body.email ?? '').trim().toLowerCase();
    const name = String(body.name ?? '').trim().slice(0, 80);
    const subject = String(body.subject ?? '').trim().slice(0, 140);
    const message = String(body.message ?? '').trim().slice(0, 3000);
    const pageUrl = String(body.pageUrl ?? '').trim().slice(0, 300);
    const locale = body.locale === 'en' ? 'en' : 'th';
    const rawCat = String(body.category ?? 'bug') as SupportCategory;
    const category: SupportCategory = SUPPORT_CATEGORIES.includes(rawCat)
      ? rawCat
      : 'bug';

    // Validate up to 3 compressed image data URLs (max ~700KB each)
    const attachments: string[] = Array.isArray(body.attachments)
      ? body.attachments
          .filter(
            (item): item is string =>
              typeof item === 'string' &&
              item.startsWith('data:image/') &&
              item.length <= 750_000
          )
          .slice(0, 3)
      : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }
    if (subject.length < 3) {
      return NextResponse.json(
        { error: 'Please enter a short subject.' },
        { status: 400 }
      );
    }
    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Please describe your issue in a bit more detail.' },
        { status: 400 }
      );
    }

    let userId: string | null = null;
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) userId = user.id;
    }

    const service = getServiceClient();
    if (!service) {
      return NextResponse.json(
        { error: 'Support database is not configured.' },
        { status: 503 }
      );
    }

    const ticketCode = generateTicketCode();
    const baseRow = {
      ticket_code: ticketCode,
      user_id: userId,
      name,
      email,
      category,
      subject,
      message,
      page_url: pageUrl,
      locale,
      status: 'open',
      admin_reply: '',
    };

    let { data, error } = await service
      .from('support_tickets')
      .insert({ ...baseRow, attachments })
      .select('*')
      .single();

    // Graceful fallback if attachments column hasn't been added via SQL yet
    if (error && error.message?.includes('attachments')) {
      const retry = await service
        .from('support_tickets')
        .insert(baseRow)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      console.error('Support ticket insert error:', error);
      return NextResponse.json(
        { error: error?.message ?? 'Could not submit support ticket.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ticket: mapSupportTicketRow(data as SupportTicketRow) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
}
