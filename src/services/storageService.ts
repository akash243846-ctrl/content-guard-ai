import { supabase } from '../lib/supabaseClient';
import type { ContentType, SupabaseBucketName } from '../types';

export const BUCKET_BY_CONTENT_TYPE: Record<
  Exclude<ContentType, 'text'>,
  SupabaseBucketName
> = {
  image: 'uploaded-images',
  video: 'original-media',
  audio: 'processed-audio',
};

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export interface StorageUploadResult {
  ok: boolean;
  bucketNotFound?: boolean;
  bucket: SupabaseBucketName;
  path: string;
  signedUrl: string | null;
  error?: string;
}

export async function uploadPrivateMediaFile(params: {
  userId: string;
  uploadId: string;
  contentType: Exclude<ContentType, 'text'>;
  file: File;
}): Promise<StorageUploadResult> {
  const { userId, uploadId, contentType, file } = params;
  const bucket = BUCKET_BY_CONTENT_TYPE[contentType];
  const safeName = sanitizeFilename(file.name);
  const path = `${userId}/${uploadId}/${safeName}`;

  if (!supabase) {
    return {
      ok: false,
      bucket,
      path,
      signedUrl: null,
      error: 'Authentication service is temporarily unavailable.',
    };
  }

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    const msgLower = uploadError.message.toLowerCase();
    const isBucketMissing =
      msgLower.includes('bucket not found') ||
      msgLower.includes('does not exist');

    return {
      ok: false,
      bucketNotFound: isBucketMissing,
      bucket,
      path,
      signedUrl: null,
      error: isBucketMissing
        ? 'Media storage is temporarily unavailable. Please try again later.'
        : uploadError.message,
    };
  }

  const signedUrl = await createPrivateSignedUrl(bucket, path, 600);

  return {
    ok: true,
    bucket,
    path,
    signedUrl,
  };
}

export async function createPrivateSignedUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 300,
  options?: { download?: string | boolean }
): Promise<string | null> {
  if (!supabase || !bucket || !path) return null;
  const cleanBucket = bucket.trim();
  const cleanPath = path.trim().replace(/^\/+/, '');
  if (!cleanBucket || !cleanPath) return null;

  const { data, error } = await supabase.storage
    .from(cleanBucket)
    .createSignedUrl(cleanPath, expiresInSeconds, options);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}
