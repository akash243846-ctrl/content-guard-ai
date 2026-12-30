-- ============================================================================
-- ContentGuard AI — Private Supabase Storage Buckets & RLS Policies
-- Run this script in Supabase Dashboard -> SQL Editor AFTER 001_contentguard_schema.sql
-- ============================================================================

-- 1. Create private buckets (public = false)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'original-media',
    'original-media',
    false,
    209715200, -- 200 MB
    array['video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac']
  ),
  (
    'uploaded-images',
    'uploaded-images',
    false,
    26214400, -- 25 MB
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  ),
  (
    'processed-audio',
    'processed-audio',
    false,
    52428800, -- 50 MB
    array['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/x-m4a', 'audio/aac']
  ),
  (
    'extracted-frames',
    'extracted-frames',
    false,
    10485760, -- 10 MB
    array['image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Optional: Allow authenticated clients to verify bucket existence via listBuckets()
drop policy if exists "Authenticated users can list ContentGuard buckets" on storage.buckets;
create policy "Authenticated users can list ContentGuard buckets"
  on storage.buckets for select
  to authenticated
  using (id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames'));

-- 2. Strict User-Scoped Storage Object Policies
-- Every file must be stored under `<auth.uid()>/<filename>`

drop policy if exists "Users can upload files into own folder" on storage.objects;
create policy "Users can upload files into own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read own files in private buckets" on storage.objects;
create policy "Users can read own files in private buckets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own files in private buckets" on storage.objects;
create policy "Users can update own files in private buckets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own files in private buckets" on storage.objects;
create policy "Users can delete own files in private buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('original-media', 'uploaded-images', 'processed-audio', 'extracted-frames')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
