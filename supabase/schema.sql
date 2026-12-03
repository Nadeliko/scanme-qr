-- Run this SQL in Supabase Dashboard -> SQL Editor
-- 1. Member saved QR codes table (with Row Level Security)

create table if not exists public.saved_qrs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  type text not null,
  payload text not null,
  style jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_qrs_user_created
  on public.saved_qrs (user_id, created_at desc);

alter table public.saved_qrs enable row level security;

drop policy if exists "Users can view own saved QRs" on public.saved_qrs;
create policy "Users can view own saved QRs"
  on public.saved_qrs
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved QRs" on public.saved_qrs;
create policy "Users can insert own saved QRs"
  on public.saved_qrs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved QRs" on public.saved_qrs;
create policy "Users can delete own saved QRs"
  on public.saved_qrs
  for delete
  using (auth.uid() = user_id);

-- 2. Privacy-first anonymous analytics table (Traffic, Free Downloads, Scans)
-- Never stores user URLs, Wi-Fi passwords, or personal payloads.

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('page_view', 'qr_download', 'qr_scan')),
  qr_type text,
  format text,
  is_image_qr boolean not null default false,
  is_member boolean not null default false,
  locale text,
  country text,
  path text,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created
  on public.analytics_events (created_at desc);

create index if not exists idx_analytics_events_type_created
  on public.analytics_events (event_type, created_at desc);

alter table public.analytics_events enable row level security;
-- No public read/write policies: written & queried strictly on the server via SUPABASE_SERVICE_ROLE_KEY.

-- 3. Phase 2: Dynamic QR Codes (Editable destination URL + scan counter)

create table if not exists public.dynamic_qrs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null unique,
  label text not null,
  target_url text not null,
  is_active boolean not null default true,
  scan_count integer not null default 0,
  last_scanned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dynamic_qrs_user_created
  on public.dynamic_qrs (user_id, created_at desc);

create unique index if not exists idx_dynamic_qrs_slug
  on public.dynamic_qrs (slug);

alter table public.dynamic_qrs enable row level security;

drop policy if exists "Users can view own dynamic QRs" on public.dynamic_qrs;
create policy "Users can view own dynamic QRs"
  on public.dynamic_qrs
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own dynamic QRs" on public.dynamic_qrs;
create policy "Users can insert own dynamic QRs"
  on public.dynamic_qrs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own dynamic QRs" on public.dynamic_qrs;
create policy "Users can update own dynamic QRs"
  on public.dynamic_qrs
  for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own dynamic QRs" on public.dynamic_qrs;
create policy "Users can delete own dynamic QRs"
  on public.dynamic_qrs
  for delete
  using (auth.uid() = user_id);

-- 4. Per-scan analytics log for Dynamic QR detail dashboard
create table if not exists public.dynamic_qr_scans (
  id uuid primary key default gen_random_uuid(),
  qr_id uuid not null references public.dynamic_qrs (id) on delete cascade,
  device_type text not null default 'mobile',
  browser text not null default 'Other',
  country text,
  scanned_at timestamptz not null default now()
);

create index if not exists idx_dynamic_qr_scans_qr_time
  on public.dynamic_qr_scans (qr_id, scanned_at desc);

-- 5. User Support Tickets (Public submission + Member history + Admin management)
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  name text not null default '',
  email text not null,
  category text not null check (category in ('bug', 'qr_scan', 'canvas', 'account', 'business', 'other')),
  subject text not null,
  message text not null,
  page_url text not null default '',
  locale text not null default 'th',
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  admin_reply text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_tickets
  add column if not exists attachments jsonb not null default '[]'::jsonb;

create index if not exists idx_support_tickets_status_created
  on public.support_tickets (status, created_at desc);

create index if not exists idx_support_tickets_user_created
  on public.support_tickets (user_id, created_at desc);

alter table public.support_tickets enable row level security;

drop policy if exists "Users can view own support tickets" on public.support_tickets;
create policy "Users can view own support tickets"
  on public.support_tickets
  for select
  using (auth.uid() = user_id);


alter table public.dynamic_qr_scans enable row level security;
