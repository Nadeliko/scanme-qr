import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/features/auth/session';
import {
  addSavedQrForUser,
  listSavedQrsForUser,
} from '@/features/auth/userStore';
import type { SavedQrItem } from '@/features/auth/types';
import type { QrContentType, QrStyleConfig } from '@/features/qr-generator/types';
import { getSupabaseServerClient } from '@/lib/supabase/server';

interface SavedQrRow {
  id: string;
  user_id: string;
  label: string;
  type: QrContentType;
  payload: string;
  style: QrStyleConfig;
  created_at: string;
}

function mapRow(row: SavedQrRow): SavedQrItem {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label,
    type: row.type,
    payload: row.payload,
    style: row.style,
    createdAt: row.created_at,
  };
}

export async function GET() {
  const supabase = await getSupabaseServerClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('saved_qrs')
      .select('id, user_id, label, type, payload, style, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      items: ((data ?? []) as SavedQrRow[]).map(mapRow),
    });
  }

  // Local fallback
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const items = listSavedQrsForUser(userId);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      label?: string;
      type?: QrContentType;
      payload?: string;
      style?: QrStyleConfig;
    };

    if (!body.type || !body.payload?.trim() || !body.style) {
      return NextResponse.json(
        { error: 'Missing required QR fields.' },
        { status: 400 }
      );
    }

    const label = body.label?.trim() || body.payload.slice(0, 48);
    const payload = body.payload.trim();
    const supabase = await getSupabaseServerClient();

    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { data, error } = await supabase
        .from('saved_qrs')
        .insert({
          user_id: user.id,
          label,
          type: body.type,
          payload,
          style: body.style,
        })
        .select('id, user_id, label, type, payload, style, created_at')
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? 'Failed to save QR.' },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { item: mapRow(data as SavedQrRow) },
        { status: 201 }
      );
    }

    // Local fallback
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const item = addSavedQrForUser({
      userId,
      label,
      type: body.type,
      payload,
      style: body.style,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}
