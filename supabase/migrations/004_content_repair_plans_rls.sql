-- ============================================================================
-- ContentGuard AI — Privileges, RLS & Realtime for content_repair_plans
-- Ensures authenticated frontend users can read their own AI repair plans
-- while n8n / backend service_role can insert and manage repair plans.
-- ============================================================================

grant select on table public.content_repair_plans to authenticated;
grant all on table public.content_repair_plans to service_role;

alter table public.content_repair_plans enable row level security;

drop policy if exists "Users can select own repair plans" on public.content_repair_plans;
create policy "Users can select own repair plans"
  on public.content_repair_plans for select
  to authenticated
  using (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.content_repair_plans;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
