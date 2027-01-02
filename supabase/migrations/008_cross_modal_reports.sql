-- ============================================================================
-- ContentGuard AI — Cross-Modal Intelligence Reports Table & RLS
-- Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.cross_modal_reports (
  id uuid primary key default gen_random_uuid(),
  upload_id uuid not null unique references public.content_uploads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,

  original_decision text not null default 'PENDING',
  scene_context text not null default '',
  audio_visual_consistency text not null default 'UNCLEAR'
    check (audio_visual_consistency in ('CONSISTENT', 'CONTRADICTORY', 'UNCLEAR', 'PARTIAL_INPUT')),
  mismatches_detected jsonb not null default '[]'::jsonb,
  false_positive_likely boolean not null default false,
  false_positive_reason text not null default '',
  contextual_risk_level text not null default 'None'
    check (contextual_risk_level in ('None', 'Low', 'Medium', 'High', 'Critical')),
  confidence_score double precision
    check (confidence_score is null or (confidence_score >= 0 and confidence_score <= 1)),
  contextual_recommendation text not null default 'NEEDS_REVIEW'
    check (contextual_recommendation in ('APPROVED', 'BLOCKED', 'NEEDS_REVIEW')),
  reasoning text not null default '',
  status text not null default 'COMPLETED'
    check (status in ('COMPLETED', 'PARTIAL_INPUT', 'FAILED')),
  raw_analysis jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cross_modal_reports_user_created
  on public.cross_modal_reports (user_id, created_at desc);

create index if not exists idx_cross_modal_reports_recommendation
  on public.cross_modal_reports (user_id, contextual_recommendation);

drop trigger if exists trg_cross_modal_reports_updated_at on public.cross_modal_reports;
create trigger trg_cross_modal_reports_updated_at
  before update on public.cross_modal_reports
  for each row execute function public.set_updated_at();

grant select on table public.cross_modal_reports to authenticated;
grant all on table public.cross_modal_reports to service_role;

alter table public.cross_modal_reports enable row level security;

drop policy if exists "Users can select own cross modal reports" on public.cross_modal_reports;
create policy "Users can select own cross modal reports"
  on public.cross_modal_reports for select
  to authenticated
  using (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.cross_modal_reports;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

notify pgrst, 'reload schema';
