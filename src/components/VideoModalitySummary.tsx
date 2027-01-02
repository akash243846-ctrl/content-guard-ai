import {
  CheckCircle2,
  Clock,
  Mic,
  ShieldCheck,
  Video,
  VolumeX,
  Wrench,
  XCircle,
} from 'lucide-react';
import { deriveVideoModalityBreakdown } from '../services/moderationService';
import type { ModalityStatus, ModerationRecord } from '../types';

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

export function VideoModalitySummary({
  record,
  compact = false,
}: VideoModalitySummaryProps) {
  if (record.contentType !== 'video') {
    return null;
  }

  const breakdown = deriveVideoModalityBreakdown(record);
  const isApproved = record.decision === 'APPROVED';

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

      {!compact &&
        breakdown.frameResults &&
        breakdown.frameResults.length > 0 && (
          <div className="mt-3.5 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#C8B9A6]">
              Analyzed Frame-by-Frame Breakdown ({breakdown.frameResults.length})
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {breakdown.frameResults.map((fr) => (
                <div
                  key={fr.frameNumber}
                  className="rounded-lg border border-[#EDE3D5]/10 bg-[#1E1B18] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#D2AA77]">
                      Frame {fr.frameNumber} ({fr.timestampSeconds}s)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        fr.flagged
                          ? 'bg-red-500/15 text-red-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {fr.flagged ? 'FLAGGED' : 'APPROVED'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#C8B9A6]">
                    {fr.reason}
                  </p>
                </div>
              ))}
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
