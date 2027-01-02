-- ============================================================================
-- ContentGuard AI — Automatically Sanitize Repaired Video Paths in Postgres
-- Prevents accidental trailing n8n field text inside repaired_storage_path
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

create or replace function public.sanitize_content_repair_plans_fields()
returns trigger
language plpgsql
as $$
declare
  extracted_size text;
  cleaned_path text;
begin
  if new.repaired_storage_bucket is not null then
    new.repaired_storage_bucket := btrim(new.repaired_storage_bucket);
  end if;

  if new.repaired_storage_path is not null then
    new.repaired_storage_path := regexp_replace(btrim(new.repaired_storage_path), '^/+', '');

    if new.repaired_file_size_bytes is null and new.repaired_storage_path ~* 'repaired_file_size_bytes' then
      extracted_size := (regexp_match(new.repaired_storage_path, 'repaired_file_size_bytes[^0-9]*([0-9]+)', 'i'))[1];
      if extracted_size is not null then
        new.repaired_file_size_bytes := extracted_size::bigint;
      end if;
    end if;

    cleaned_path := (regexp_match(new.repaired_storage_path, '^(.+?\.(?:mp4|webm|mov))(?:[[:space:]]|$)', 'i'))[1];
    if cleaned_path is not null then
      new.repaired_storage_path := btrim(cleaned_path);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sanitize_content_repair_plans_fields on public.content_repair_plans;
create trigger trg_sanitize_content_repair_plans_fields
  before insert or update on public.content_repair_plans
  for each row
  execute function public.sanitize_content_repair_plans_fields();

-- Clean any existing rows already stored with trailing text
update public.content_repair_plans
set
  repaired_storage_path = btrim((regexp_match(repaired_storage_path, '^(.+?\.(?:mp4|webm|mov))(?:[[:space:]]|$)', 'i'))[1]),
  repaired_file_size_bytes = coalesce(
    repaired_file_size_bytes,
    (regexp_match(repaired_storage_path, 'repaired_file_size_bytes[^0-9]*([0-9]+)', 'i'))[1]::bigint
  )
where repaired_storage_path ~* '\.(mp4|webm|mov)[[:space:]]+';
