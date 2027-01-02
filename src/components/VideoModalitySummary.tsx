import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Maximize2,
  Mic,
  RefreshCw,
  ShieldCheck,
  Video,
  VolumeX,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { deriveVideoModalityBreakdown } from '../services/moderationService';
import { fetchExtractedFrameSignedUrls } from '../services/storageService';
import type {
  ModalityStatus,
  ModerationRecord,
  VideoFrameCheckItem,
} from '../types';

interface VideoModalitySummaryProps {
  record: ModerationRecord;
  compact?: boolean;
}

function renderStatusChip(status: ModalityStatus) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/14 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        APPROVED
      </span>
    );
  }
  if (status === 'BLOCKED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/14 px-2.5 py-0.5 text-[11px] font-bold text-red-300">
        <XCircle className="h-3 w-3" />
        BLOCKED
      </span>
    );
  }
  if (status === 'NO AUDIO') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#EDE3D5]/18 bg-[#EDE3D5]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#C8B9A6]">
        <VolumeX className="h-3 w-3" />
        NO AUDIO
      </span>
    );
  }
  if (status === 'NEEDS REVIEW') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#D2AA77]/35 bg-[#D2AA77]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E6C79C]">
        NEEDS REVIEW
      </span>
    );
  }
  if (status === 'FAILED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#EDE3D5]/18 bg-[#EDE3D5]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#C8B9A6]">
        FAILED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#D2AA77]/30 bg-[#D2AA77]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#D2AA77]">
      <Clock className="h-3 w-3" />
      PENDING
    </span>
  );
}

function formatFrameTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function VideoModalitySummary({
  record,
  compact = false,
}: VideoModalitySummaryProps) {
  const { user } = useAuth();
  const [frameUrls, setFrameUrls] = useState<Record<number, string>>({});
  const [loadingFrames, setLoadingFrames] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'blocked' | 'approved'>(
    'all'
  );
  const [lightboxFrame, setLightboxFrame] =
    useState<VideoFrameCheckItem | null>(null);

  const breakdown = useMemo(
    () => deriveVideoModalityBreakdown(record),
    [record]
  );

  const frameResults = useMemo(
    () => breakdown.frameResults ?? [],
    [breakdown.frameResults]
  );

  const effectiveUserId =
    record.userId ||
    record.storagePath?.split('/')[0] ||
    user?.id ||
    '';

  const frameKeySignature = useMemo(
    () =>
      frameResults
        .map((fr) => `${fr.frameNumber}:${fr.storagePath ?? ''}`)
        .join('|'),
    [frameResults]
  );

  const loadFrameThumbnails = useCallback(async () => {
    if (
      record.contentType !== 'video' ||
      !effectiveUserId ||
      !record.id ||
      frameResults.length === 0
    ) {
      setFrameUrls({});
      return;
    }

    const explicitPathsByFrame: Record<number, string> = {};
    for (const fr of frameResults) {
      if (fr.storagePath) {
        explicitPathsByFrame[fr.frameNumber] = fr.storagePath;
      }
    }

    setLoadingFrames(true);
    try {
      const urls = await fetchExtractedFrameSignedUrls({
        userId: effectiveUserId,
        uploadId: record.id,
        frameNumbers: frameResults.map((fr) => fr.frameNumber),
        explicitPathsByFrame,
      });
      setFrameUrls(urls);
    } finally {
      setLoadingFrames(false);
    }
  }, [record.contentType, record.id, effectiveUserId, frameResults]);

  useEffect(() => {
    let active = true;
    if (
      record.contentType !== 'video' ||
      !effectiveUserId ||
      !record.id ||
      frameResults.length === 0
    ) {
      setFrameUrls({});
      return;
    }

    const explicitPathsByFrame: Record<number, string> = {};
    for (const fr of frameResults) {
      if (fr.storagePath) {
        explicitPathsByFrame[fr.frameNumber] = fr.storagePath;
      }
    }

    setLoadingFrames(true);
    fetchExtractedFrameSignedUrls({
      userId: effectiveUserId,
      uploadId: record.id,
      frameNumbers: frameResults.map((fr) => fr.frameNumber),
      explicitPathsByFrame,
    })
      .then((urls) => {
        if (active) setFrameUrls(urls);
      })
      .finally(() => {
        if (active) setLoadingFrames(false);
      });

    return () => {
      active = false;
    };
  }, [record.contentType, record.id, effectiveUserId, frameKeySignature, frameResults]);

  if (record.contentType !== 'video') {
    return null;
  }

  const isApproved = record.decision === 'APPROVED';
  const blockedFramesCount = frameResults.filter((fr) => fr.flagged).length;
  const approvedFramesCount = frameResults.length - blockedFramesCount;
  const filteredFrames = frameResults.filter((fr) => {
    if (filterMode === 'blocked') return fr.flagged;
    if (filterMode === 'approved') return !fr.flagged;
    return true;
  });

  return (
    <div
      className={`rounded-2xl border ${
        isApproved
          ? 'border-emerald-500/30 bg-[#1B221D]'
          : record.decision === 'BLOCKED'
            ? 'border-red-500/30 bg-[#231919]'
            : 'border-[#EDE3D5]/14 bg-[#1E1B18]'
      } ${compact ? 'mt-3 p-3.5' : 'p-5'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              isApproved
                ? 'bg-emerald-500/15 text-emerald-300'
                : record.decision === 'BLOCKED'
                  ? 'bg-red-500/15 text-red-300'
                  : 'bg-[#D2AA77]/15 text-[#D2AA77]'
            }`}
          >
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#EDE3D5] sm:text-sm">
              Video Frames &amp; Audio Verification
            </h4>
            <p className="text-xs text-[#C8B9A6]">
              {breakdown.combinedVerdictReason}
            </p>
          </div>
        </div>
        {renderStatusChip(
          record.decision === 'PENDING'
            ? 'PENDING'
            : record.decision === 'FAILED'
              ? 'FAILED'
              : record.decision
        )}
      </div>

      <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EDE3D5]">
              <Video className="h-3.5 w-3.5 text-[#D2AA77]" />
              Video Frames
              {typeof breakdown.framesAnalyzedCount === 'number' && (
                <span className="rounded-md bg-[#26221D] px-1.5 py-0.5 text-[10px] font-semibold text-[#C8B9A6]">
                  {breakdown.framesAnalyzedCount} frames
                </span>
              )}
            </span>
            {renderStatusChip(breakdown.framesStatus)}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#C8B9A6]">
            {breakdown.framesSummary}
          </p>
          {breakdown.firstVisualViolationLabel && (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-red-500/25 bg-red-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
              <Clock className="h-3 w-3 shrink-0" />
              {breakdown.firstVisualViolationLabel}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EDE3D5]">
              <Mic className="h-3.5 w-3.5 text-[#D2AA77]" />
              Audio Track
              {breakdown.audioLanguage && (
                <span className="rounded-md bg-[#26221D] px-1.5 py-0.5 text-[10px] font-semibold text-[#C8B9A6]">
                  {breakdown.audioLanguage}
                </span>
              )}
            </span>
            {renderStatusChip(breakdown.audioStatus)}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#C8B9A6]">
            {breakdown.audioSummary}
          </p>
          {breakdown.firstAudioViolationLabel && (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-red-500/25 bg-red-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
              <Clock className="h-3 w-3 shrink-0" />
              {breakdown.firstAudioViolationLabel}
            </p>
          )}
        </div>
      </div>

      {frameResults.length > 0 && (
        <div className="mt-3.5 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#EDE3D5]">
                Analyzed Frame-by-Frame Breakdown ({frameResults.length})
              </p>
              <p className="text-[11px] text-[#A79986]">
                {blockedFramesCount > 0
                  ? `${blockedFramesCount} blocked • ${approvedFramesCount} approved`
                  : `All ${approvedFramesCount} extracted frames approved`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {frameResults.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      filterMode === 'all'
                        ? 'border-[#D2AA77]/50 bg-[#D2AA77]/18 text-[#EDE3D5]'
                        : 'border-[#EDE3D5]/12 bg-[#1E1B18] text-[#A79986] hover:text-[#EDE3D5]'
                    }`}
                  >
                    All ({frameResults.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('blocked')}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      filterMode === 'blocked'
                        ? 'border-red-500/45 bg-red-500/18 text-red-200'
                        : 'border-[#EDE3D5]/12 bg-[#1E1B18] text-[#A79986] hover:text-red-300'
                    }`}
                  >
                    Blocked ({blockedFramesCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('approved')}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      filterMode === 'approved'
                        ? 'border-emerald-500/45 bg-emerald-500/18 text-emerald-200'
                        : 'border-[#EDE3D5]/12 bg-[#1E1B18] text-[#A79986] hover:text-emerald-300'
                    }`}
                  >
                    Approved ({approvedFramesCount})
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void loadFrameThumbnails()}
                disabled={loadingFrames}
                title="Refresh frame images"
                className="inline-flex items-center gap-1 rounded-lg border border-[#EDE3D5]/12 bg-[#1E1B18] px-2 py-1 text-[10px] font-semibold text-[#C8B9A6] hover:border-[#D2AA77]/40 hover:text-[#EDE3D5] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingFrames ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>
          </div>

          {filteredFrames.length === 0 ? (
            <p className="rounded-lg border border-[#EDE3D5]/10 bg-[#1E1B18] p-3 text-center text-xs text-[#A79986]">
              No frames match this filter.
            </p>
          ) : (
            <div
              className={`grid gap-2.5 ${
                compact
                  ? 'sm:grid-cols-2 lg:grid-cols-3'
                  : 'sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {filteredFrames.map((fr) => {
                const imgUrl = frameUrls[fr.frameNumber];
                return (
                  <div
                    key={fr.frameNumber}
                    className={`overflow-hidden rounded-xl border bg-[#1E1B18] transition ${
                      fr.flagged
                        ? 'border-red-500/40 shadow-[0_0_0_1px_rgba(239,68,68,0.12)]'
                        : 'border-emerald-500/30'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#12100E]">
                      {imgUrl ? (
                        <button
                          type="button"
                          onClick={() => setLightboxFrame(fr)}
                          className="group relative block h-full w-full text-left focus:outline-none"
                        >
                          <img
                            src={imgUrl}
                            alt={`Frame ${fr.frameNumber} at ${formatFrameTimestamp(
                              fr.timestampSeconds
                            )}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45" />
                          <span className="absolute bottom-2 right-2 inline-flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-white/90 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                            <Maximize2 className="h-3 w-3" />
                          </span>
                        </button>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#A79986]">
                          <ImageIcon className="h-5 w-5 opacity-50" />
                          <span className="text-[10px]">
                            {loadingFrames
                              ? 'Loading frame...'
                              : 'Frame preview unavailable'}
                          </span>
                        </div>
                      )}

                      <span className="pointer-events-none absolute left-2 top-2 rounded-md border border-white/15 bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#EDE3D5] backdrop-blur-sm">
                        Frame {fr.frameNumber} •{' '}
                        {formatFrameTimestamp(fr.timestampSeconds)}
                      </span>

                      <span
                        className={`pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold backdrop-blur-sm ${
                          fr.flagged
                            ? 'border-red-500/45 bg-red-950/85 text-red-200'
                            : 'border-emerald-500/45 bg-emerald-950/85 text-emerald-200'
                        }`}
                      >
                        {fr.flagged ? (
                          <XCircle className="h-2.5 w-2.5" />
                        ) : (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        )}
                        {fr.flagged ? 'BLOCKED' : 'APPROVED'}
                      </span>
                    </div>

                    <div className="p-2.5 text-xs">
                      {fr.categories.length > 0 && (
                        <div className="mb-1.5 flex flex-wrap gap-1">
                          {fr.categories.map((cat) => (
                            <span
                              key={cat}
                              className="rounded-md border border-red-500/30 bg-red-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-red-300"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="line-clamp-3 text-[11px] leading-snug text-[#C8B9A6]">
                        {fr.reason}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {lightboxFrame && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxFrame(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#EDE3D5]/18 bg-[#1B1815] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EDE3D5]/12 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-[#D2AA77]">
                  Frame {lightboxFrame.frameNumber} (
                  {formatFrameTimestamp(lightboxFrame.timestampSeconds)})
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    lightboxFrame.flagged
                      ? 'border-red-500/35 bg-red-500/15 text-red-300'
                      : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {lightboxFrame.flagged ? (
                    <XCircle className="h-3 w-3" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {lightboxFrame.flagged ? 'BLOCKED' : 'APPROVED'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxFrame(null)}
                className="rounded-lg border border-[#EDE3D5]/14 bg-[#26221D] p-1.5 text-[#C8B9A6] hover:text-[#EDE3D5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {frameUrls[lightboxFrame.frameNumber] && (
              <div className="bg-black">
                <img
                  src={frameUrls[lightboxFrame.frameNumber]}
                  alt={`Frame ${lightboxFrame.frameNumber}`}
                  className="max-h-[60vh] w-full object-contain"
                />
              </div>
            )}
            <div className="space-y-2 p-4">
              {lightboxFrame.categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {lightboxFrame.categories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-md border border-red-500/30 bg-red-500/12 px-2 py-0.5 text-[11px] font-semibold text-red-300"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs leading-relaxed text-[#EDE3D5]">
                {lightboxFrame.reason}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function inlineModalityPillClass(status: ModalityStatus): string {
  if (status === 'APPROVED') {
    return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300';
  }
  if (status === 'BLOCKED') {
    return 'border-red-500/30 bg-red-500/12 text-red-300';
  }
  if (status === 'NEEDS REVIEW') {
    return 'border-[#D2AA77]/35 bg-[#D2AA77]/14 text-[#E6C79C]';
  }
  if (status === 'NO AUDIO') {
    return 'border-[#EDE3D5]/16 bg-[#EDE3D5]/8 text-[#C8B9A6]';
  }
  return 'border-[#D2AA77]/28 bg-[#D2AA77]/12 text-[#D2AA77]';
}

interface VideoModalityInlineBadgesProps {
  record: ModerationRecord;
  showSummaryNote?: boolean;
}

export function VideoModalityInlineBadges({
  record,
  showSummaryNote = false,
}: VideoModalityInlineBadgesProps) {
  if (record.contentType !== 'video' || !record.hasModerationResult) {
    return null;
  }

  const breakdown = deriveVideoModalityBreakdown(record);

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${inlineModalityPillClass(
            breakdown.framesStatus
          )}`}
        >
          <Video className="h-2.5 w-2.5" />
          Frames: {breakdown.framesStatus}
          {typeof breakdown.framesAnalyzedCount === 'number'
            ? ` (${breakdown.framesAnalyzedCount})`
            : ''}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${inlineModalityPillClass(
            breakdown.audioStatus
          )}`}
        >
          <Mic className="h-2.5 w-2.5" />
          Audio: {breakdown.audioStatus}
          {breakdown.audioLanguage ? ` (${breakdown.audioLanguage})` : ''}
        </span>
        {record.repairPlan && (
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
              record.repairPlan.repairedStoragePath
                ? 'border-emerald-500/30 bg-emerald-500/14 text-emerald-300'
                : record.repairPlan.status.toUpperCase() === 'NOT_REPAIRABLE'
                  ? 'border-red-500/30 bg-red-500/14 text-red-300'
                  : 'border-[#D2AA77]/35 bg-[#D2AA77]/15 text-[#E6C79C]'
            }`}
          >
            <Wrench className="h-2.5 w-2.5" />
            {record.repairPlan.repairedStoragePath
              ? 'Repaired MP4'
              : record.repairPlan.status.toUpperCase() === 'NOT_REPAIRABLE'
                ? 'Not Repairable'
                : 'Repair Plan'}
          </span>
        )}
      </div>
      {showSummaryNote && (
        <p className="text-[11px] font-medium leading-snug text-[#C8B9A6]">
          {record.decision === 'APPROVED'
            ? breakdown.audioStatus === 'NO AUDIO'
              ? 'Video frames approved (no audio) — full video approved.'
              : 'Video frames & audio both approved — full video approved.'
            : breakdown.combinedVerdictReason}
        </p>
      )}
    </div>
  );
}
