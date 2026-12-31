-- ============================================================================
-- ContentGuard AI — Private Supabase Storage Bucket for Repaired Videos
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'repaired-videos',
  'repaired-videos',
  false,
  209715200, -- 200 MB
  array['video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Authenticated users can list repaired-videos bucket" on storage.buckets;
create policy "Authenticated users can list repaired-videos bucket"
  on storage.buckets for select
  to authenticated
  using (id = 'repaired-videos');

drop policy if exists "Users can upload repaired videos into own folder" on storage.objects;
create policy "Users can upload repaired videos into own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'repaired-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read own repaired videos" on storage.objects;
create policy "Users can read own repaired videos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'repaired-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own repaired videos" on storage.objects;
create policy "Users can update own repaired videos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'repaired-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'repaired-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own repaired videos" on storage.objects;
create policy "Users can delete own repaired videos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'repaired-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
