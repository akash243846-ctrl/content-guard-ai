-- ============================================================================
-- ContentGuard AI — Grant PostgreSQL Table Privileges to Supabase Roles
-- Fixes SQLSTATE 42501 ("permission denied for table ...") while preserving RLS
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
