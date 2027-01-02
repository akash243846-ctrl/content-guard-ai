-- ============================================================================
-- ContentGuard AI — Store Repaired Video Metadata on content_repair_plans
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

alter table public.content_repair_plans
  add column if not exists repaired_storage_bucket text,
  add column if not exists repaired_storage_path text,
  add column if not exists repaired_file_size_bytes bigint,
  add column if not exists repaired_duration_seconds double precision,
  add column if not exists repaired_at timestamptz;

notify pgrst, 'reload schema';
