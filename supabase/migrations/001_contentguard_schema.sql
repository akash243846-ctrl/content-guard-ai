-- ============================================================================
-- ContentGuard AI — Supabase PostgreSQL Schema & Row Level Security
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  organization text not null default '',
  role text not null default 'Moderation Reviewer',
  timezone text not null default 'UTC+05:30 (Asia/Kolkata)',
  default_scan_language text not null default 'Auto Detect'
    check (default_scan_language in ('Auto Detect', 'English', 'Hindi', 'Hinglish')),
  auto_archive_days integer not null default 90
    check (auto_archive_days between 7 and 365),
  strict_mode_alerts boolean not null default true,
  compact_tables boolean not null default false,
  notification_preferences jsonb not null default '{
    "blockedContentEmail": true,
    "needsReviewDigest": true,
    "policyChangeAlerts": true,
    "apiConnectionAlerts": true,
    "inAppToasts": true
  }'::jsonb,
  security_preferences jsonb not null default '{
    "twoFactorRequired": true,
    "sessionTimeoutMinutes": 60,
    "auditLoggingEnabled": true,
    "ipAllowlistNote": "Configured via Supabase Auth"
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile row on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 2. CONTENT_UPLOADS
-- ============================================================================
create table if not exists public.content_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_name text not null,
  content_type text not null
    check (content_type in ('image', 'video', 'audio', 'text')),
  storage_bucket text,
  storage_path text,
  mime_type text,
  file_size_bytes bigint,
  duration_sec double precision,
  text_content text,
  language text default 'Auto Detect'
    check (language in ('Auto Detect', 'English', 'Hindi', 'Hinglish')),
  processing_status text not null default 'Uploaded'
    check (processing_status in ('Uploaded', 'Queued', 'Processing', 'Completed', 'Failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_uploads_user_created
  on public.content_uploads (user_id, created_at desc);
create index if not exists idx_content_uploads_type
  on public.content_uploads (user_id, content_type);
create index if not exists idx_content_uploads_status
  on public.content_uploads (user_id, processing_status);

drop trigger if exists trg_content_uploads_updated_at on public.content_uploads;
create trigger trg_content_uploads_updated_at
  before update on public.content_uploads
  for each row execute function public.set_updated_at();

alter table public.content_uploads enable row level security;

drop policy if exists "Users can select own uploads" on public.content_uploads;
create policy "Users can select own uploads"
  on public.content_uploads for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own uploads" on public.content_uploads;
create policy "Users can insert own uploads"
  on public.content_uploads for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own uploads" on public.content_uploads;
create policy "Users can update own uploads"
  on public.content_uploads for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own uploads" on public.content_uploads;
create policy "Users can delete own uploads"
  on public.content_uploads for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. MODERATION_RESULTS
-- ============================================================================
create table if not exists public.moderation_results (
  id uuid primary key default gen_random_uuid(),
  upload_id uuid not null unique references public.content_uploads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  decision text not null default 'NEEDS REVIEW'
    check (decision in ('APPROVED', 'BLOCKED', 'NEEDS REVIEW', 'FAILED')),
  primary_category text not null default 'None',
  detected_categories text[] not null default '{}',
  severity_level text not null default 'None'
    check (severity_level in ('None', 'Low', 'Medium', 'High', 'Critical')),
  confidence_score double precision
    check (confidence_score is null or (confidence_score >= 0 and confidence_score <= 1)),
  explanation text not null default '',
  detected_text text,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_results_user_created
  on public.moderation_results (user_id, created_at desc);
create index if not exists idx_moderation_results_decision
  on public.moderation_results (user_id, decision);

alter table public.moderation_results enable row level security;

drop policy if exists "Users can select own moderation results" on public.moderation_results;
create policy "Users can select own moderation results"
  on public.moderation_results for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own moderation results" on public.moderation_results;
create policy "Users can insert own moderation results"
  on public.moderation_results for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ============================================================================
-- 4. MODERATION_FINDINGS
-- ============================================================================
create table if not exists public.moderation_findings (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.moderation_results(id) on delete cascade,
  upload_id uuid not null references public.content_uploads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  severity text not null
    check (severity in ('Low', 'Medium', 'High', 'Critical')),
  confidence_score double precision
    check (confidence_score is null or (confidence_score >= 0 and confidence_score <= 1)),
  start_sec double precision,
  end_sec double precision,
  frame_storage_path text,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_findings_result
  on public.moderation_findings (result_id);
create index if not exists idx_moderation_findings_upload
  on public.moderation_findings (upload_id);
create index if not exists idx_moderation_findings_user
  on public.moderation_findings (user_id);

alter table public.moderation_findings enable row level security;

drop policy if exists "Users can select own moderation findings" on public.moderation_findings;
create policy "Users can select own moderation findings"
  on public.moderation_findings for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own moderation findings" on public.moderation_findings;
create policy "Users can insert own moderation findings"
  on public.moderation_findings for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ============================================================================
-- 5. MODERATION_RULES
-- ============================================================================
create table if not exists public.moderation_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  description text not null default '',
  enabled boolean not null default true,
  severity text not null
    check (severity in ('Low', 'Medium', 'High', 'Critical')),
  confidence_threshold integer not null default 75
    check (confidence_threshold between 50 and 99),
  recommended_action text not null default 'Block'
    check (recommended_action in ('Approve', 'Block', 'Needs Review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

create index if not exists idx_moderation_rules_user
  on public.moderation_rules (user_id);

drop trigger if exists trg_moderation_rules_updated_at on public.moderation_rules;
create trigger trg_moderation_rules_updated_at
  before update on public.moderation_rules
  for each row execute function public.set_updated_at();

alter table public.moderation_rules enable row level security;

drop policy if exists "Users can view own moderation rules" on public.moderation_rules;
create policy "Users can view own moderation rules"
  on public.moderation_rules for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own moderation rules" on public.moderation_rules;
create policy "Users can insert own moderation rules"
  on public.moderation_rules for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own moderation rules" on public.moderation_rules;
create policy "Users can update own moderation rules"
  on public.moderation_rules for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own moderation rules" on public.moderation_rules;
create policy "Users can delete own moderation rules"
  on public.moderation_rules for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 6. POSTGRESQL TABLE GRANTS (Required alongside RLS policies)
-- ============================================================================
grant usage on schema public to authenticated, service_role;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.content_uploads to authenticated;
grant select, insert on table public.moderation_results to authenticated;
grant select, insert on table public.moderation_findings to authenticated;
grant select, insert, update, delete on table public.moderation_rules to authenticated;

grant all on table
  public.profiles,
  public.content_uploads,
  public.moderation_results,
  public.moderation_findings,
  public.moderation_rules
to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;
