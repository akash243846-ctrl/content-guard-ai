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

/**
 * Fetches temporary signed URLs (10 min) for extracted video frame JPEGs stored
 * in the private `extracted-frames` bucket under `<userId>/<uploadId>/frames/`.
 * Returns a map keyed by 1-indexed frame number.
 */
export async function fetchExtractedFrameSignedUrls(params: {
  userId: string;
  uploadId: string;
  frameNumbers: number[];
  explicitPathsByFrame?: Record<number, string>;
  expiresInSeconds?: number;
}): Promise<Record<number, string>> {
  const {
    userId,
    uploadId,
    frameNumbers,
    explicitPathsByFrame = {},
    expiresInSeconds = 600,
  } = params;

  if (!supabase || !userId || !uploadId || frameNumbers.length === 0) {
    return {};
  }

  const folder = `${userId}/${uploadId}/frames`;
  const pathByFrame = new Map<number, string>();

  for (const num of frameNumbers) {
    const explicit = explicitPathsByFrame[num]?.trim().replace(/^\/+/, '');
    if (explicit) {
      pathByFrame.set(num, explicit);
    }
  }

  // List actual objects in user's folder when explicit paths weren't persisted
  if (pathByFrame.size < frameNumbers.length) {
    const { data: listed } = await supabase.storage
      .from('extracted-frames')
      .list(folder, {
        limit: 120,
        sortBy: { column: 'name', order: 'asc' },
      });

    if (Array.isArray(listed) && listed.length > 0) {
      for (const obj of listed) {
        const name = obj?.name ?? '';
        const match = name.match(/frame_(\d+)\./i);
        if (match) {
          const parsedNum = Number(match[1]);
          if (Number.isFinite(parsedNum) && !pathByFrame.has(parsedNum)) {
            pathByFrame.set(parsedNum, `${folder}/${name}`);
          }
        }
      }
    }
  }

  // Deterministic fallback matching media-worker naming (`frame_%04d.jpg`)
  for (const num of frameNumbers) {
    if (!pathByFrame.has(num)) {
      pathByFrame.set(
        num,
        `${folder}/frame_${String(num).padStart(4, '0')}.jpg`
      );
    }
  }

  const entries = Array.from(pathByFrame.entries());
  const paths = entries.map(([, path]) => path);
  if (paths.length === 0) return {};

  const { data, error } = await supabase.storage
    .from('extracted-frames')
    .createSignedUrls(paths, expiresInSeconds);

  if (error || !Array.isArray(data)) {
    return {};
  }

  const result: Record<number, string> = {};
  data.forEach((item, idx) => {
    const frameNum = entries[idx]?.[0];
    if (frameNum && item?.signedUrl) {
      result[frameNum] = item.signedUrl;
    }
  });

  return result;
}
