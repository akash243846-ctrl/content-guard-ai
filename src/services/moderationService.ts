import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type {
  ContentRepairPlan,
  ContentType,
  CrossModalConsistency,
  CrossModalRecommendation,
  CrossModalReport,
  CrossModalReportStatus,
  FindingSource,
  ModerationCategory,
  ModerationDecision,
  ModerationRecord,
  ProcessingState,
  RepairActionItem,
  ScanExecutionResult,
  SeverityLevel,
  TextLanguage,
  VideoFrameCheckItem,
  VideoModalityBreakdown,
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

function parseRawMetadataSafe(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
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
    userId: row.user_id,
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
      'Content submitted securely. Awaiting AI moderation evaluation.',
    detectedText: rawRes?.detected_text ?? undefined,
    language: row.language ?? undefined,
    timestamps: timestamps.length > 0 ? timestamps : undefined,
    rawMetadata: parseRawMetadataSafe(rawRes?.raw_metadata),
    textContent: row.text_content ?? undefined,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
  };
}

function extractVideoAndAudioSegments(explanation: string): {
  frameNote: string;
  audioNote: string;
  generalNote: string;
} {
  const segments = explanation
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);

  const frameParts: string[] = [];
  const audioParts: string[] = [];
  const generalParts: string[] = [];

  for (const seg of segments) {
    if (/^(visual(\s*frames?)?|video\s*frames?|frame\s*\d*)\s*:/i.test(seg)) {
      frameParts.push(
        seg
          .replace(/^(visual(\s*frames?)?|video\s*frames?|frame\s*\d*)\s*:\s*/i, '')
          .trim()
      );
    } else if (/^(audio(\s*track)?|extracted\s*audio)\s*:/i.test(seg)) {
      audioParts.push(
        seg.replace(/^(audio(\s*track)?|extracted\s*audio)\s*:\s*/i, '').trim()
      );
    } else {
      generalParts.push(seg);
    }
  }

  return {
    frameNote: frameParts.join(' '),
    audioNote: audioParts.join(' '),
    generalNote: generalParts.join(' '),
  };
}

/**
 * Derives an honest per-stream (video frames + audio track) status summary
 * strictly from stored Supabase moderation_results, findings, and metadata.
 */
export function deriveVideoModalityBreakdown(
  record: ModerationRecord
): VideoModalityBreakdown {
  if (!record.hasModerationResult || record.decision === 'PENDING') {
    return {
      framesStatus: 'PENDING',
      framesSummary: 'Awaiting visual frame analysis.',
      audioStatus: 'PENDING',
      audioSummary: 'Awaiting extracted audio analysis.',
      combinedVerdictReason:
        'Pending AI moderation results for both video frames and audio track.',
    };
  }

  if (record.decision === 'FAILED') {
    return {
      framesStatus: 'FAILED',
      framesSummary: record.explanation || 'Video frame moderation failed.',
      audioStatus: 'FAILED',
      audioSummary: record.explanation || 'Audio track moderation failed.',
      combinedVerdictReason:
        record.explanation || 'Video processing or moderation failed and may need retry.',
    };
  }

  const allFindings = record.timestamps ?? [];
  const frameFindings = allFindings.filter((f) => f.source === 'video_frame');
  const audioFindings = allFindings.filter((f) => f.source === 'audio_track');
  const { frameNote, audioNote, generalNote } = extractVideoAndAudioSegments(
    record.explanation || ''
  );

  const rawMeta = record.rawMetadata ?? null;
  const audioMeta =
    rawMeta && typeof rawMeta.audio === 'object' && rawMeta.audio !== null
      ? (rawMeta.audio as Record<string, unknown>)
      : null;
  const audioAnalysisMeta =
    rawMeta &&
    typeof rawMeta.audio_analysis === 'object' &&
    rawMeta.audio_analysis !== null
      ? (rawMeta.audio_analysis as Record<string, unknown>)
      : null;
  const visualAnalysisMeta =
    rawMeta &&
    typeof rawMeta.visual_analysis === 'object' &&
    rawMeta.visual_analysis !== null
      ? (rawMeta.visual_analysis as Record<string, unknown>)
      : null;

  const hasNoAudioTrack = audioMeta?.available === false;

  const parsedFrameResults: VideoFrameCheckItem[] = Array.isArray(
    visualAnalysisMeta?.frame_results
  )
    ? (visualAnalysisMeta.frame_results as Array<Record<string, unknown>>).map(
        (fr, idx) => {
          const flagsObj =
            fr.flags && typeof fr.flags === 'object'
              ? (fr.flags as Record<string, unknown>)
              : {};
          const cats = Array.isArray(fr.detected_categories)
            ? fr.detected_categories.filter(Boolean).map(String)
            : [];
          const hasFlagTrue = Object.values(flagsObj).some((v) => v === true);
          const flagged =
            cats.length > 0 ||
            fr.needs_human_review === true ||
            hasFlagTrue;
          return {
            frameNumber: Number(fr.frame_number ?? idx + 1),
            timestampSeconds: Number(fr.timestamp_seconds ?? idx),
            severity: String(fr.severity ?? (flagged ? 'medium' : 'none')),
            reason: String(fr.reason ?? ''),
            flagged,
            categories: cats,
            storagePath:
              typeof fr.storage_path === 'string' && fr.storage_path.trim()
                ? fr.storage_path.trim()
                : null,
          };
        }
      )
    : [];

  const framesAnalyzedCount =
    typeof visualAnalysisMeta?.total_frames_analyzed === 'number'
      ? visualAnalysisMeta.total_frames_analyzed
      : parsedFrameResults.length > 0
        ? parsedFrameResults.length
        : undefined;

  const visualReasonFromMeta =
    typeof visualAnalysisMeta?.reason === 'string'
      ? visualAnalysisMeta.reason.trim()
      : '';
  const audioReasonFromMeta =
    typeof audioAnalysisMeta?.reason === 'string'
      ? audioAnalysisMeta.reason.trim()
      : '';
  const audioLanguageFromMeta =
    typeof audioAnalysisMeta?.language === 'string' &&
    audioAnalysisMeta.language.trim() &&
    audioAnalysisMeta.language.trim().toLowerCase() !== 'unknown'
      ? audioAnalysisMeta.language.trim()
      : null;

  const visualMetaDecision = visualAnalysisMeta?.decision
    ? normalizeDecision(visualAnalysisMeta.decision)
    : null;
  const audioMetaDecision = audioAnalysisMeta?.decision
    ? normalizeDecision(audioAnalysisMeta.decision)
    : null;

  if (record.decision === 'APPROVED') {
    return {
      framesStatus: 'APPROVED',
      framesSummary:
        visualReasonFromMeta ||
        frameNote ||
        generalNote ||
        'All extracted video frames passed visual moderation with no policy violations detected.',
      framesAnalyzedCount,
      frameResults: parsedFrameResults.length > 0 ? parsedFrameResults : undefined,
      audioStatus: hasNoAudioTrack ? 'NO AUDIO' : 'APPROVED',
      audioSummary: hasNoAudioTrack
        ? 'No audio track was detected in this video; visual frames passed moderation.'
        : audioReasonFromMeta ||
          audioNote ||
          (record.detectedText
            ? 'Extracted audio track and spoken transcript passed moderation with no policy violations.'
            : 'Audio track passed moderation with no abusive or harmful speech detected.'),
      audioLanguage: audioLanguageFromMeta,
      combinedVerdictReason: hasNoAudioTrack
        ? 'Extracted video frames were approved (no audio track present), so the entire video is APPROVED.'
        : 'Both video frames and audio track were approved, so the entire video is APPROVED.',
    };
  }

  // BLOCKED or NEEDS REVIEW
  const verdict = record.decision === 'BLOCKED' ? 'BLOCKED' : 'NEEDS REVIEW';
  const hasExplicitFrameIssue =
    frameFindings.length > 0 ||
    parsedFrameResults.some((fr) => fr.flagged);
  const rawFindingsList = Array.isArray(rawMeta?.findings)
    ? (rawMeta.findings as Array<Record<string, unknown>>)
    : [];
  const audioMetaFindings = Array.isArray(audioAnalysisMeta?.findings)
    ? (audioAnalysisMeta.findings as Array<Record<string, unknown>>)
    : rawFindingsList;
  const hasExplicitAudioIssue =
    audioFindings.length > 0 ||
    audioMetaDecision === 'BLOCKED' ||
    audioMetaDecision === 'NEEDS REVIEW';

  const formatMmSs = (sec: number): string => {
    const safe = Math.max(0, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  let firstVisualViolationLabel: string | null = null;
  const firstFlaggedFrame = parsedFrameResults.find((fr) => fr.flagged);
  if (firstFlaggedFrame) {
    const cats =
      firstFlaggedFrame.categories.length > 0
        ? ` • ${firstFlaggedFrame.categories.join(', ')}`
        : '';
    firstVisualViolationLabel = `Started at Frame ${firstFlaggedFrame.frameNumber} (${formatMmSs(firstFlaggedFrame.timestampSeconds)})${cats}`;
  } else if (frameFindings.length > 0) {
    const first = frameFindings[0];
    firstVisualViolationLabel = `Detected at ${formatMmSs(first.startSec)} – ${formatMmSs(first.endSec)} • ${first.category}`;
  } else if (record.repairPlan && record.repairPlan.visualRepairs.length > 0) {
    const first = record.repairPlan.visualRepairs[0];
    firstVisualViolationLabel = `Detected at ${formatMmSs(first.timestamp_start_seconds)} – ${formatMmSs(first.timestamp_end_seconds)}`;
  }

  let firstAudioViolationLabel: string | null = null;
  const timedAudioMeta = audioMetaFindings.find(
    (item) =>
      typeof (
        item.timestamp_start_seconds ??
        item.start_sec ??
        item.start_timestamp_seconds
      ) === 'number'
  );
  if (timedAudioMeta) {
    const s = Number(
      timedAudioMeta.timestamp_start_seconds ??
        timedAudioMeta.start_sec ??
        timedAudioMeta.start_timestamp_seconds ??
        0
    );
    const e = Number(
      timedAudioMeta.timestamp_end_seconds ??
        timedAudioMeta.end_sec ??
        timedAudioMeta.end_timestamp_seconds ??
        s
    );
    const cat = String(timedAudioMeta.category ?? '').trim();
    firstAudioViolationLabel = `Started at ${formatMmSs(s)}${e > s ? ` – ${formatMmSs(e)}` : ''}${cat ? ` • ${cat}` : ''}`;
  } else if (audioFindings.length > 0) {
    const first = audioFindings[0];
    firstAudioViolationLabel = `Detected at ${formatMmSs(first.startSec)} – ${formatMmSs(first.endSec)} • ${first.category}`;
  } else if (record.repairPlan && record.repairPlan.audioRepairs.length > 0) {
    const first = record.repairPlan.audioRepairs[0];
    firstAudioViolationLabel = `Detected at ${formatMmSs(first.timestamp_start_seconds)} – ${formatMmSs(first.timestamp_end_seconds)}`;
  }

  let framesStatus: VideoModalityBreakdown['framesStatus'] = hasExplicitFrameIssue
    ? verdict
    : (visualMetaDecision ?? verdict);
  let audioStatus: VideoModalityBreakdown['audioStatus'] = hasNoAudioTrack
    ? 'NO AUDIO'
    : (audioMetaDecision ?? verdict);

  if (
    (hasExplicitFrameIssue || visualMetaDecision === 'BLOCKED' || visualMetaDecision === 'NEEDS REVIEW') &&
    !hasExplicitAudioIssue &&
    !audioMetaDecision
  ) {
    framesStatus = verdict;
    if (!hasNoAudioTrack && (audioReasonFromMeta || audioNote || record.detectedText)) {
      audioStatus = 'APPROVED';
    }
  } else if (
    hasExplicitAudioIssue &&
    !hasExplicitFrameIssue &&
    visualMetaDecision !== 'BLOCKED' &&
    visualMetaDecision !== 'NEEDS REVIEW'
  ) {
    audioStatus = verdict;
    if (visualReasonFromMeta || frameNote || parsedFrameResults.length > 0) {
      framesStatus = 'APPROVED';
    }
  }

  return {
    framesStatus,
    framesSummary:
      visualReasonFromMeta ||
      frameNote ||
      (framesStatus === 'APPROVED'
        ? 'Video frames passed moderation.'
        : record.explanation || 'Visual frame content triggered a policy check.'),
    framesAnalyzedCount,
    frameResults: parsedFrameResults.length > 0 ? parsedFrameResults : undefined,
    firstVisualViolationLabel,
    audioStatus,
    audioSummary: hasNoAudioTrack
      ? 'Video contains no audio track.'
      : audioReasonFromMeta ||
        audioNote ||
        (audioStatus === 'APPROVED'
          ? 'Extracted audio track passed moderation.'
          : record.explanation || 'Audio track content triggered a policy check.'),
    audioLanguage: audioLanguageFromMeta,
    firstAudioViolationLabel,
    combinedVerdictReason:
      verdict === 'BLOCKED'
        ? 'Policy violation detected in the video frames or audio track, so the video is BLOCKED.'
        : 'Human review required after evaluating video frames and audio track.',
  };
}

interface RawRepairPlanRow {
  id: string;
  upload_id: string;
  repair_required: boolean;
  repair_summary: string | null;
  visual_repairs: unknown;
  audio_repairs: unknown;
  status: string | null;
  created_at: string;
  repaired_storage_bucket?: string | null;
  repaired_storage_path?: string | null;
  repaired_file_size_bytes?: number | null;
  repaired_duration_seconds?: number | null;
  repaired_at?: string | null;
}

const REPAIR_PLAN_BASE_COLUMNS =
  'id, upload_id, repair_required, repair_summary, visual_repairs, audio_repairs, status, created_at';
const REPAIR_PLAN_FULL_COLUMNS = `${REPAIR_PLAN_BASE_COLUMNS}, repaired_storage_bucket, repaired_storage_path, repaired_file_size_bytes, repaired_duration_seconds, repaired_at`;

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return error.code === '42703' || error.code === 'PGRST204' || msg.includes('column');
}

function parseRepairItems(raw: unknown): RepairActionItem[] {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        list = JSON.parse(trimmed);
      } catch {
        return [];
      }
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const startSec = Number(
        item.timestamp_start_seconds ??
          item.start_timestamp_seconds ??
          item.start_sec ??
          item.timestamp_seconds ??
          0
      );
      const endSec = Number(
        item.timestamp_end_seconds ??
          item.end_timestamp_seconds ??
          item.end_sec ??
          item.timestamp_seconds ??
          startSec
      );
      const frameNum =
        typeof item.frame_number === 'number' && Number.isFinite(item.frame_number)
          ? item.frame_number
          : undefined;

      return {
        timestamp_start_seconds: Number.isFinite(startSec) ? startSec : 0,
        timestamp_end_seconds: Number.isFinite(endSec) ? endSec : 0,
        frame_number: frameNum,
        action: String(item.action ?? 'REVIEW').trim().toUpperCase(),
        reason: String(item.reason ?? '').trim(),
      };
    });
}

function normalizeRepairedStorageFields(
  rawBucket: unknown,
  rawPath: unknown,
  rawFileSize: unknown
): {
  repairedStorageBucket: string | null;
  repairedStoragePath: string | null;
  repairedFileSizeBytes: number | null;
} {
  const repairedStorageBucket =
    typeof rawBucket === 'string' && rawBucket.trim() ? rawBucket.trim() : null;

  let repairedStoragePath: string | null = null;
  let repairedFileSizeBytes =
    typeof rawFileSize === 'number' && Number.isFinite(rawFileSize)
      ? rawFileSize
      : null;

  if (typeof rawPath === 'string' && rawPath.trim()) {
    const trimmed = rawPath.trim().replace(/^\/+/, '');
    if (repairedFileSizeBytes === null) {
      const sizeMatch = trimmed.match(
        /repaired_file_size_bytes\s*(?:→|:)?\s*=?\s*(\d+)/i
      );
      if (sizeMatch?.[1]) {
        const parsed = Number(sizeMatch[1]);
        if (Number.isFinite(parsed)) {
          repairedFileSizeBytes = parsed;
        }
      }
    }
    const mediaMatch = trimmed.match(/^(.+?\.(?:mp4|webm|mov))(?=\s|$)/i);
    repairedStoragePath = mediaMatch?.[1]
      ? mediaMatch[1].trim()
      : trimmed.split(/\s+/)[0];
  }

  return {
    repairedStorageBucket,
    repairedStoragePath,
    repairedFileSizeBytes,
  };
}

function mapRepairPlanRow(row: RawRepairPlanRow): ContentRepairPlan {
  const {
    repairedStorageBucket,
    repairedStoragePath,
    repairedFileSizeBytes,
  } = normalizeRepairedStorageFields(
    row.repaired_storage_bucket,
    row.repaired_storage_path,
    row.repaired_file_size_bytes
  );

  return {
    id: row.id,
    uploadId: row.upload_id,
    repairRequired: Boolean(row.repair_required),
    repairSummary: (row.repair_summary ?? '').trim(),
    visualRepairs: parseRepairItems(row.visual_repairs),
    audioRepairs: parseRepairItems(row.audio_repairs),
    status: (row.status ?? 'READY_FOR_REPAIR').trim(),
    createdAt: row.created_at,
    repairedStorageBucket,
    repairedStoragePath,
    repairedFileSizeBytes,
    repairedDurationSec:
      typeof row.repaired_duration_seconds === 'number'
        ? row.repaired_duration_seconds
        : null,
    repairedAt: row.repaired_at ?? null,
  };
}

function isRepairPermissionOrMissingError(error: {
  code?: string;
  message?: string;
} | null): string | null {
  if (!error) return null;
  const msg = (error.message ?? '').toLowerCase();
  if (error.code === '42501' || msg.includes('permission denied')) {
    return 'Unable to load detailed repair plan details right now. Please contact workspace support.';
  }
  if (isMissingTableError(error)) {
    return null;
  }
  return error.message ?? 'Failed to fetch repair plans.';
}

async function queryRepairPlanRows(
  userId: string,
  uploadId?: string
): Promise<{
  rows: RawRepairPlanRow[];
  error: { code?: string; message?: string } | null;
}> {
  const client = supabase;
  if (!client) return { rows: [], error: null };

  const runSelect = async (columns: string) => {
    let query = client
      .from('content_repair_plans')
      .select(columns)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (uploadId) {
      query = query.eq('upload_id', uploadId).limit(1);
    }
    return query;
  };

  let { data, error } = await runSelect(REPAIR_PLAN_FULL_COLUMNS);
  if (error && isMissingColumnError(error)) {
    ({ data, error } = await runSelect(REPAIR_PLAN_BASE_COLUMNS));
  }

  return {
    rows: (data ?? []) as unknown as RawRepairPlanRow[],
    error,
  };
}

async function fetchRepairPlansByUser(
  userId: string
): Promise<{ plans: Map<string, ContentRepairPlan>; repairPlanError: string | null }> {
  const plans = new Map<string, ContentRepairPlan>();
  if (!supabase || !userId) return { plans, repairPlanError: null };

  try {
    const { rows, error } = await queryRepairPlanRows(userId);
    if (error) {
      return {
        plans,
        repairPlanError: isRepairPermissionOrMissingError(error),
      };
    }

    for (const row of rows) {
      if (row.upload_id && !plans.has(row.upload_id)) {
        plans.set(row.upload_id, mapRepairPlanRow(row));
      }
    }
    return { plans, repairPlanError: null };
  } catch {
    return { plans, repairPlanError: null };
  }
}

async function fetchRepairPlanForUpload(
  userId: string,
  uploadId: string
): Promise<{ plan: ContentRepairPlan | null; repairPlanError: string | null }> {
  if (!supabase || !userId || !uploadId) {
    return { plan: null, repairPlanError: null };
  }
  try {
    const { rows, error } = await queryRepairPlanRows(userId, uploadId);
    if (error) {
      return {
        plan: null,
        repairPlanError: isRepairPermissionOrMissingError(error),
      };
    }
    return {
      plan: rows[0] ? mapRepairPlanRow(rows[0]) : null,
      repairPlanError: null,
    };
  } catch {
    return { plan: null, repairPlanError: null };
  }
}

interface RawCrossModalReportRow {
  id: string;
  upload_id: string;
  original_decision: string | null;
  scene_context: string | null;
  audio_visual_consistency: string | null;
  mismatches_detected: unknown;
  false_positive_likely: boolean | null;
  false_positive_reason: string | null;
  contextual_risk_level: string | null;
  confidence_score: number | null;
  contextual_recommendation: string | null;
  reasoning: string | null;
  status: string | null;
  created_at: string;
  updated_at?: string | null;
}

const CROSS_MODAL_COLUMNS =
  'id, upload_id, original_decision, scene_context, audio_visual_consistency, mismatches_detected, false_positive_likely, false_positive_reason, contextual_risk_level, confidence_score, contextual_recommendation, reasoning, status, created_at, updated_at';

function parseMismatchesList(raw: unknown): string[] {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        list = JSON.parse(trimmed);
      } catch {
        return trimmed ? [trimmed] : [];
      }
    } else {
      return trimmed ? [trimmed] : [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        return String(rec.description ?? rec.reason ?? rec.note ?? JSON.stringify(rec)).trim();
      }
      return '';
    })
    .filter(Boolean);
}

function mapCrossModalReportRow(row: RawCrossModalReportRow): CrossModalReport {
  const consistencyRaw = String(row.audio_visual_consistency ?? 'UNCLEAR')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const consistency: CrossModalConsistency =
    consistencyRaw === 'CONSISTENT' ||
    consistencyRaw === 'CONTRADICTORY' ||
    consistencyRaw === 'PARTIAL_INPUT'
      ? consistencyRaw
      : 'UNCLEAR';

  const recRaw = String(row.contextual_recommendation ?? 'NEEDS_REVIEW')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const recommendation: CrossModalRecommendation =
    recRaw === 'APPROVED' || recRaw === 'BLOCKED' ? recRaw : 'NEEDS_REVIEW';

  const riskRaw = String(row.contextual_risk_level ?? 'None').trim();
  const titleRisk = riskRaw.charAt(0).toUpperCase() + riskRaw.slice(1).toLowerCase();
  const riskLevel: SeverityLevel =
    titleRisk === 'Low' ||
    titleRisk === 'Medium' ||
    titleRisk === 'High' ||
    titleRisk === 'Critical'
      ? titleRisk
      : 'None';

  const statusRaw = String(row.status ?? 'COMPLETED')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const status: CrossModalReportStatus =
    statusRaw === 'PARTIAL_INPUT' || statusRaw === 'FAILED' ? statusRaw : 'COMPLETED';

  return {
    id: row.id,
    uploadId: row.upload_id,
    originalDecision: (row.original_decision ?? 'PENDING').trim(),
    sceneContext: (row.scene_context ?? '').trim(),
    audioVisualConsistency: consistency,
    mismatchesDetected: parseMismatchesList(row.mismatches_detected),
    falsePositiveLikely: Boolean(row.false_positive_likely),
    falsePositiveReason: (row.false_positive_reason ?? '').trim(),
    contextualRiskLevel: riskLevel,
    confidenceScore: normalizeConfidence(row.confidence_score),
    contextualRecommendation: recommendation,
    reasoning: (row.reasoning ?? '').trim(),
    status,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}

async function fetchCrossModalReportsByUser(
  userId: string
): Promise<Map<string, CrossModalReport>> {
  const map = new Map<string, CrossModalReport>();
  if (!supabase || !userId) return map;
  try {
    const { data, error } = await supabase
      .from('cross_modal_reports')
      .select(CROSS_MODAL_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error || !data) return map;

    for (const row of data as unknown as RawCrossModalReportRow[]) {
      if (row.upload_id && !map.has(row.upload_id)) {
        map.set(row.upload_id, mapCrossModalReportRow(row));
      }
    }
    return map;
  } catch {
    return map;
  }
}

async function fetchCrossModalReportForUpload(
  userId: string,
  uploadId: string
): Promise<CrossModalReport | null> {
  if (!supabase || !userId || !uploadId) return null;
  try {
    const { data, error } = await supabase
      .from('cross_modal_reports')
      .select(CROSS_MODAL_COLUMNS)
      .eq('user_id', userId)
      .eq('upload_id', uploadId)
      .order('created_at', { ascending: false })
      .limit(1);
    if (error || !data || !data[0]) return null;
    return mapCrossModalReportRow(data[0] as unknown as RawCrossModalReportRow);
  } catch {
    return null;
  }
}

export async function fetchUserModerationRecords(userId: string): Promise<{
  schemaReady: boolean;
  records: ModerationRecord[];
  error?: string;
  repairPlanError?: string | null;
}> {
  if (!supabase || !userId) {
    return { schemaReady: false, records: [], repairPlanError: null };
  }

  const [{ data, error }, repairRes, crossModalMap] = await Promise.all([
    supabase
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
      .order('created_at', { ascending: false }),
    fetchRepairPlansByUser(userId),
    fetchCrossModalReportsByUser(userId),
  ]);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        schemaReady: false,
        records: [],
        repairPlanError: repairRes.repairPlanError,
        error:
          'Workspace records could not be loaded. Please try again later.',
      };
    }
    return {
      schemaReady: true,
      records: [],
      repairPlanError: repairRes.repairPlanError,
      error: error.message,
    };
  }

  const records = ((data ?? []) as unknown as RawUploadRow[]).map((row) => ({
    ...mapUploadRowToRecord(row),
    repairPlan: repairRes.plans.get(row.id) ?? null,
    crossModalReport: crossModalMap.get(row.id) ?? null,
  }));
  return {
    schemaReady: true,
    records,
    repairPlanError: repairRes.repairPlanError,
  };
}

export async function fetchModerationRecordWithSignedUrl(
  userId: string,
  recordId: string
): Promise<{
  schemaReady: boolean;
  record: ModerationRecord | null;
  error?: string;
  repairPlanError?: string | null;
}> {
  if (!supabase || !userId) {
    return { schemaReady: false, record: null, repairPlanError: null };
  }

  const [{ data, error }, repairRes, crossModalReport] = await Promise.all([
    supabase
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
      .maybeSingle(),
    fetchRepairPlanForUpload(userId, recordId),
    fetchCrossModalReportForUpload(userId, recordId),
  ]);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        schemaReady: false,
        record: null,
        repairPlanError: repairRes.repairPlanError,
      };
    }
    return {
      schemaReady: true,
      record: null,
      error: error.message,
      repairPlanError: repairRes.repairPlanError,
    };
  }

  if (!data) {
    return {
      schemaReady: true,
      record: null,
      repairPlanError: repairRes.repairPlanError,
    };
  }

  const record = {
    ...mapUploadRowToRecord(data as unknown as RawUploadRow),
    repairPlan: repairRes.plan,
    crossModalReport,
  };
  if (record.storageBucket && record.storagePath) {
    record.signedPreviewUrl = await createPrivateSignedUrl(
      record.storageBucket,
      record.storagePath,
      600
    );
  }

  return {
    schemaReady: true,
    record,
    repairPlanError: repairRes.repairPlanError,
  };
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
      message: 'Analysis service is unavailable.',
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
        ? 'Upload service is temporarily unavailable. Please try again later.'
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
