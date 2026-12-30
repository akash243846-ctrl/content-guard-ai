import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type {
  ContentType,
  FindingSource,
  ModerationCategory,
  ModerationDecision,
  ModerationRecord,
  ProcessingState,
  ScanExecutionResult,
  SeverityLevel,
  TextLanguage,
  VideoTimestampFinding,
} from '../types';
import { triggerStartModeration } from './edgeFunctionService';
import {
  createPrivateSignedUrl,
  uploadPrivateMediaFile,
} from './storageService';

export const ACCEPTED_EXTENSIONS: Record<Exclude<ContentType, 'text'>, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  audio: [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/ogg',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
  ],
};

export const MAX_FILE_SIZE_BYTES: Record<Exclude<ContentType, 'text'>, number> = {
  image: 25 * 1024 * 1024, // 25 MB
  video: 200 * 1024 * 1024, // 200 MB
  audio: 50 * 1024 * 1024, // 50 MB
};

export const MAX_TEXT_CHARS = 10000;

export function isModerationApiConfigured(): boolean {
  return isSupabaseConfigured;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function detectVideoOrAudioType(
  file: File
): 'video' | 'audio' | null {
  const mime = (file.type ?? '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (
    mime.startsWith('audio/') ||
    ['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(ext)
  ) {
    return 'audio';
  }
  if (
    mime.startsWith('video/') ||
    ['mp4', 'webm', 'mov'].includes(ext)
  ) {
    return 'video';
  }
  return null;
}

export function validateUploadFile(
  file: File,
  contentType: Exclude<ContentType, 'text'>
): FileValidationResult {
  const allowedMimes = ACCEPTED_EXTENSIONS[contentType];
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const fallbackValidByExt: Record<Exclude<ContentType, 'text'>, string[]> = {
    image: ['png', 'jpg', 'jpeg', 'webp', 'gif'],
    video: ['mp4', 'webm', 'mov'],
    audio: ['mp3', 'wav', 'ogg', 'm4a', 'aac'],
  };

  const mimeMatch = file.type ? allowedMimes.includes(file.type) : false;
  const extMatch = fallbackValidByExt[contentType].includes(ext);

  if (!mimeMatch && !extMatch) {
    return {
      valid: false,
      error: `Unsupported ${contentType} format (${file.name}). Accepted formats: ${fallbackValidByExt[contentType].join(', ').toUpperCase()}.`,
    };
  }

  const maxSize = MAX_FILE_SIZE_BYTES[contentType];
  if (file.size > maxSize) {
    const maxMb = Math.round(maxSize / (1024 * 1024));
    return {
      valid: false,
      error: `File exceeds the ${maxMb} MB limit for ${contentType} moderation.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'Selected file appears to be empty (0 bytes).',
    };
  }

  return { valid: true };
}

export function validateTextPayload(text: string): FileValidationResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter text content to validate before submitting.',
    };
  }
  if (text.length > MAX_TEXT_CHARS) {
    return {
      valid: false,
      error: `Text exceeds maximum limit of ${MAX_TEXT_CHARS.toLocaleString()} characters.`,
    };
  }
  return { valid: true };
}

export function extractMediaDuration(
  objectUrl: string,
  kind: 'video' | 'audio'
): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    el.preload = 'metadata';

    const cleanup = () => {
      el.removeAttribute('src');
      el.load();
    };

    el.onloadedmetadata = () => {
      const duration = Number.isFinite(el.duration) ? el.duration : null;
      cleanup();
      resolve(duration);
    };

    el.onerror = () => {
      cleanup();
      resolve(null);
    };

    el.src = objectUrl;
  });
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('relation')
  );
}

interface RawFindingRow {
  category: string;
  severity: string;
  confidence_score?: number | null;
  start_sec: number | null;
  end_sec: number | null;
  frame_storage_path?: string | null;
  note: string;
}

interface RawResultRow {
  id: string;
  decision: ModerationDecision;
  primary_category: string;
  detected_categories: string[] | null;
  severity_level: SeverityLevel;
  confidence_score: number | null;
  explanation: string;
  detected_text: string | null;
  raw_metadata?: Record<string, unknown> | null;
  moderation_findings?: RawFindingRow[] | null;
}

interface RawUploadRow {
  id: string;
  user_id: string;
  content_name: string;
  content_type: ContentType;
  storage_bucket: string | null;
  storage_path: string | null;
  mime_type: string | null;
  file_size_bytes: number | null;
  duration_sec: number | null;
  text_content: string | null;
  language: TextLanguage | null;
  processing_status: ProcessingState;
  created_at: string;
  moderation_results?: RawResultRow | RawResultRow[] | null;
}

function normalizeDecision(raw: unknown): ModerationDecision {
  const upper = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/_/g, ' ');
  if (
    upper === 'APPROVED' ||
    upper === 'BLOCKED' ||
    upper === 'NEEDS REVIEW' ||
    upper === 'FAILED'
  ) {
    return upper;
  }
  return 'NEEDS REVIEW';
}

function normalizeConfidence(raw: number | null | undefined): number | null {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) {
    return null;
  }
  if (raw > 1 && raw <= 100) {
    return Math.max(0, Math.min(1, raw / 100));
  }
  return Math.max(0, Math.min(1, raw));
}

function classifyFindingSource(f: RawFindingRow): FindingSource {
  const noteLower = (f.note ?? '').toLowerCase();
  if (
    f.frame_storage_path ||
    noteLower.includes('[frame') ||
    noteLower.includes('[video') ||
    noteLower.includes('frame_') ||
    noteLower.includes('visual frame')
  ) {
    return 'video_frame';
  }
  if (
    noteLower.includes('[audio') ||
    noteLower.includes('[speech') ||
    noteLower.includes('[transcript') ||
    noteLower.includes('audio track') ||
    noteLower.includes('spoken audio')
  ) {
    return 'audio_track';
  }
  return 'general';
}

function mapUploadRowToRecord(row: RawUploadRow): ModerationRecord {
  const rawRes = Array.isArray(row.moderation_results)
    ? row.moderation_results[0]
    : row.moderation_results;

  const findings = rawRes?.moderation_findings ?? [];
  const timestamps: VideoTimestampFinding[] = findings
    .filter(
      (f) =>
        (f.start_sec !== null && f.end_sec !== null) ||
        Boolean(f.frame_storage_path) ||
        Boolean(f.note)
    )
    .map((f) => ({
      startSec: f.start_sec ?? 0,
      endSec: f.end_sec ?? f.start_sec ?? 0,
      category: f.category as ModerationCategory,
      severity: f.severity as SeverityLevel,
      note: f.note,
      source: classifyFindingSource(f),
      frameStoragePath: f.frame_storage_path ?? null,
      confidenceScore: normalizeConfidence(f.confidence_score),
    }));

  const hasModerationResult = Boolean(rawRes);
  const normalizedDecision: ModerationDecision = rawRes
    ? normalizeDecision(rawRes.decision)
    : row.processing_status === 'Failed'
      ? 'FAILED'
      : 'PENDING';

  const effectiveProcessingStatus: ProcessingState = rawRes
    ? normalizedDecision === 'FAILED'
      ? 'Failed'
      : 'Completed'
    : row.processing_status;

  return {
    id: row.id,
    isDemoData: false,
    hasModerationResult,
    contentName: row.content_name,
    contentType: row.content_type,
    fileSizeBytes: row.file_size_bytes,
    mimeType: row.mime_type,
    durationSec: row.duration_sec,
    uploadDate: row.created_at,
    processingStatus: effectiveProcessingStatus,
    decision: normalizedDecision,
    detectedCategories: (rawRes?.detected_categories ?? []) as ModerationCategory[],
    primaryCategory: (rawRes?.primary_category ?? 'None') as ModerationCategory | 'None',
    severityLevel: rawRes?.severity_level ?? 'None',
    confidenceScore: normalizeConfidence(rawRes?.confidence_score),
    explanation:
      rawRes?.explanation ??
      'Content uploaded securely to Supabase. Awaiting AI moderation evaluation from the Supabase Edge Function + n8n pipeline.',
    detectedText: rawRes?.detected_text ?? undefined,
    language: row.language ?? undefined,
    timestamps: timestamps.length > 0 ? timestamps : undefined,
    rawMetadata: rawRes?.raw_metadata ?? null,
    textContent: row.text_content ?? undefined,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
  };
}

export async function fetchUserModerationRecords(userId: string): Promise<{
  schemaReady: boolean;
  records: ModerationRecord[];
  error?: string;
}> {
  if (!supabase || !userId) {
    return { schemaReady: false, records: [] };
  }

  const { data, error } = await supabase
    .from('content_uploads')
    .select(
      `
      id,
      user_id,
      content_name,
      content_type,
      storage_bucket,
      storage_path,
      mime_type,
      file_size_bytes,
      duration_sec,
      text_content,
      language,
      processing_status,
      created_at,
      moderation_results (
        id,
        decision,
        primary_category,
        detected_categories,
        severity_level,
        confidence_score,
        explanation,
        detected_text,
        raw_metadata,
        moderation_findings (
          category,
          severity,
          confidence_score,
          start_sec,
          end_sec,
          frame_storage_path,
          note
        )
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return {
        schemaReady: false,
        records: [],
        error:
          'Database tables have not been created yet. Run supabase/migrations/001_contentguard_schema.sql in Supabase SQL Editor.',
      };
    }
    return {
      schemaReady: true,
      records: [],
      error: error.message,
    };
  }

  const records = ((data ?? []) as unknown as RawUploadRow[]).map(
    mapUploadRowToRecord
  );
  return { schemaReady: true, records };
}

export async function fetchModerationRecordWithSignedUrl(
  userId: string,
  recordId: string
): Promise<{
  schemaReady: boolean;
  record: ModerationRecord | null;
  error?: string;
}> {
  if (!supabase || !userId) {
    return { schemaReady: false, record: null };
  }

  const { data, error } = await supabase
    .from('content_uploads')
    .select(
      `
      id,
      user_id,
      content_name,
      content_type,
      storage_bucket,
      storage_path,
      mime_type,
      file_size_bytes,
      duration_sec,
      text_content,
      language,
      processing_status,
      created_at,
      moderation_results (
        id,
        decision,
        primary_category,
        detected_categories,
        severity_level,
        confidence_score,
        explanation,
        detected_text,
        raw_metadata,
        moderation_findings (
          category,
          severity,
          confidence_score,
          start_sec,
          end_sec,
          frame_storage_path,
          note
        )
      )
    `
    )
    .eq('id', recordId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      return { schemaReady: false, record: null };
    }
    return { schemaReady: true, record: null, error: error.message };
  }

  if (!data) {
    return { schemaReady: true, record: null };
  }

  const record = mapUploadRowToRecord(data as unknown as RawUploadRow);
  if (record.storageBucket && record.storagePath) {
    record.signedPreviewUrl = await createPrivateSignedUrl(
      record.storageBucket,
      record.storagePath,
      600
    );
  }

  return { schemaReady: true, record };
}

/**
 * Uploads media to private Supabase Storage, creates a `content_uploads` record,
 * and attempts the future Supabase Edge Function trigger without inventing AI decisions.
 */
export async function submitContentForModeration(params: {
  userId: string;
  contentType: ContentType;
  file?: File;
  durationSec?: number | null;
  text?: string;
  language?: TextLanguage;
  onProgress?: (pct: number) => void;
  onStateChange?: (state: 'Uploaded' | 'Queued' | 'Processing' | 'Failed') => void;
}): Promise<ScanExecutionResult> {
  const {
    userId,
    contentType,
    file,
    durationSec = null,
    text,
    language = 'Auto Detect',
    onProgress,
    onStateChange,
  } = params;

  if (!supabase) {
    return {
      ok: false,
      backendConnected: false,
      processingState: 'Failed',
      message: 'Supabase client is not configured.',
    };
  }

  if (contentType === 'text') {
    const check = validateTextPayload(text ?? '');
    if (!check.valid) {
      return {
        ok: false,
        backendConnected: true,
        processingState: 'Failed',
        message: check.error ?? 'Invalid text payload.',
      };
    }
  } else if (!file) {
    return {
      ok: false,
      backendConnected: true,
      processingState: 'Failed',
      message: `Please select a ${contentType} file first.`,
    };
  }

  const uploadId = crypto.randomUUID();
  onProgress?.(20);

  let storageBucket: ScanExecutionResult['storageBucket'] = null;
  let storagePath: string | null = null;
  let signedUrl: string | null = null;

  if (contentType !== 'text' && file) {
    const uploadRes = await uploadPrivateMediaFile({
      userId,
      uploadId,
      contentType,
      file,
    });

    if (!uploadRes.ok) {
      onStateChange?.('Failed');
      return {
        ok: false,
        backendConnected: true,
        savedToDatabase: false,
        processingState: 'Failed',
        message:
          uploadRes.error ?? 'Failed to upload media to private storage.',
      };
    }

    storageBucket = uploadRes.bucket;
    storagePath = uploadRes.path;
    signedUrl = uploadRes.signedUrl;
  }

  onProgress?.(65);

  const trimmedText = (text ?? '').trim();
  const contentName =
    contentType === 'text'
      ? `text_submission_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.txt`
      : file!.name;

  const { data: insertedRow, error: insertError } = await supabase
    .from('content_uploads')
    .insert({
      id: uploadId,
      user_id: userId,
      content_name: contentName,
      content_type: contentType,
      storage_bucket: storageBucket,
      storage_path: storagePath,
      mime_type: contentType === 'text' ? 'text/plain' : file!.type || null,
      file_size_bytes:
        contentType === 'text'
          ? new Blob([trimmedText]).size
          : file!.size,
      duration_sec: durationSec,
      text_content: contentType === 'text' ? trimmedText : null,
      language: contentType === 'image' ? null : language,
      processing_status: 'Uploaded',
    })
    .select()
    .single();

  if (insertError) {
    onStateChange?.('Failed');
    const missing = isMissingTableError(insertError);
    return {
      ok: false,
      backendConnected: true,
      savedToDatabase: false,
      storageBucket,
      storagePath,
      signedUrl,
      processingState: 'Failed',
      message: missing
        ? 'Database table `content_uploads` is not created yet. Run supabase/migrations/001_contentguard_schema.sql in your Supabase SQL Editor.'
        : `Failed to save upload record: ${insertError.message}`,
    };
  }

  onProgress?.(100);
  onStateChange?.('Uploaded');

  const record = mapUploadRowToRecord(insertedRow as unknown as RawUploadRow);
  record.signedPreviewUrl = signedUrl;

  // Invoke authenticated Supabase Edge Function `start-moderation`
  // (never calls private n8n webhook directly from the browser)
  const edgeRes = await triggerStartModeration(uploadId);

  if (edgeRes.accepted) {
    onStateChange?.('Queued');
    record.processingStatus = 'Queued';
  } else if (edgeRes.invoked) {
    onStateChange?.('Failed');
    record.processingStatus = 'Failed';
    record.decision = 'FAILED';
  }

  return {
    ok: true,
    backendConnected: true,
    savedToDatabase: true,
    uploadId,
    storageBucket,
    storagePath,
    signedUrl,
    processingState: edgeRes.accepted
      ? 'Queued'
      : edgeRes.invoked
        ? 'Failed'
        : 'Uploaded',
    message: edgeRes.message,
    record,
  };
}

export async function startModerationForExistingUpload(
  contentId: string
) {
  return triggerStartModeration(contentId);
}
