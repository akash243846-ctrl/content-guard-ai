import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
  Video,
} from 'lucide-react';
import { createPrivateSignedUrl } from '../services/storageService';
import type { ContentRepairPlan, RepairActionItem } from '../types';
import { formatBytes, formatDuration } from '../utils/formatters';

interface ContentRepairPlanCardProps {
  plan: ContentRepairPlan;
  compact?: boolean;
}

function RepairStepsList({
  title,
  emptyLabel,
  items,
  variant,
}: {
  title: string;
  emptyLabel: string;
  items: RepairActionItem[];
  variant: 'visual' | 'audio';
}) {
  const iconSrc =
    variant === 'visual'
      ? '/photos/icon-blur-frame.png'
      : '/photos/icon-mute-audio.png';

  return (
    <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#EDE3D5]">
          <img
            src={iconSrc}
            alt=""
            aria-hidden="true"
            className="h-4.5 w-4.5 object-contain"
          />
          {title}
        </span>
        <span className="rounded-md bg-[#26221D] px-1.5 py-0.5 text-[10px] font-bold text-[#C8B9A6]">
          {items.length} {items.length === 1 ? 'action' : 'actions'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-2 text-xs text-[#A79986]">{emptyLabel}</p>
      ) : (
        <div className="mt-2.5 space-y-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#EDE3D5]/10 bg-[#1E1B18] p-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#EDE3D5]">
                  <Clock className="h-3 w-3 text-[#D2AA77]" />
                  {item.frame_number !== undefined &&
                  item.timestamp_start_seconds === item.timestamp_end_seconds
                    ? `Frame ${item.frame_number} • ${formatDuration(item.timestamp_start_seconds)}`
                    : `${formatDuration(item.timestamp_start_seconds)} – ${formatDuration(item.timestamp_end_seconds)}`}
                </span>
                <span className="rounded-full border border-[#D2AA77]/30 bg-[#D2AA77]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#E6C79C]">
                  {item.action}
                </span>
              </div>
              {item.reason && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#C8B9A6]">
                  {item.reason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContentRepairPlanCard({
  plan,
  compact = false,
}: ContentRepairPlanCardProps) {
  const repairedBucket = (plan.repairedStorageBucket || 'repaired-videos').trim();
  const repairedPath = plan.repairedStoragePath?.trim() || null;
  const hasRepairedVideo = Boolean(repairedPath);
  const downloadFileName = `repaired-${plan.uploadId.slice(0, 8)}.mp4`;

  const [signedVideoUrl, setSignedVideoUrl] = useState<string | null>(null);
  const [signedDownloadUrl, setSignedDownloadUrl] = useState<string | null>(null);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [linkRefreshed, setLinkRefreshed] = useState(false);
  const [downloadTriggered, setDownloadTriggered] = useState(false);

  const loadSignedUrl = useCallback(
    async (isCancelled?: () => boolean) => {
      if (!repairedPath) {
        setSignedVideoUrl(null);
        setSignedDownloadUrl(null);
        setUrlError(null);
        return;
      }
      setLoadingUrl(true);
      setUrlError(null);
      const [freshPreviewUrl, freshDownloadUrl] = await Promise.all([
        createPrivateSignedUrl(repairedBucket, repairedPath, 600),
        createPrivateSignedUrl(repairedBucket, repairedPath, 600, {
          download: downloadFileName,
        }),
      ]);
      if (isCancelled?.()) return;
      if (!freshPreviewUrl) {
        setUrlError(
          'Could not load temporary preview link for the repaired video. Please try refreshing the link.'
        );
        setSignedVideoUrl(null);
        setSignedDownloadUrl(null);
      } else {
        setSignedVideoUrl(freshPreviewUrl);
        setSignedDownloadUrl(freshDownloadUrl ?? freshPreviewUrl);
      }
      setLoadingUrl(false);
    },
    [downloadFileName, repairedBucket, repairedPath]
  );

  useEffect(() => {
    let active = true;
    void loadSignedUrl(() => !active);
    return () => {
      active = false;
    };
  }, [loadSignedUrl]);

  const isRepaired = hasRepairedVideo || plan.status.toUpperCase() === 'REPAIRED';
  const normalizedStatus = plan.status.toUpperCase();
  const isNotRepairable =
    !isRepaired &&
    (normalizedStatus === 'NOT_REPAIRABLE' ||
      normalizedStatus === 'BLOCKED_UNREPAIRABLE' ||
      (!plan.repairRequired &&
        plan.visualRepairs.length === 0 &&
        plan.audioRepairs.length === 0 &&
        Boolean(plan.repairSummary)));

  if (
    !plan.repairRequired &&
    plan.visualRepairs.length === 0 &&
    plan.audioRepairs.length === 0 &&
    !hasRepairedVideo &&
    !isNotRepairable
  ) {
    return null;
  }

  return (
    <div
      className={`rounded-2xl border ${
        isRepaired
          ? 'border-emerald-500/30 bg-[#1B221D]'
          : isNotRepairable
            ? 'border-red-500/30 bg-[#231919]'
            : 'border-[#D2AA77]/30 bg-[#221E19]'
      } ${compact ? 'mt-3 p-3.5' : 'p-5'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border p-1 ${
              isRepaired
                ? 'border-emerald-500/30 bg-emerald-500/12'
                : isNotRepairable
                  ? 'border-red-500/30 bg-red-500/12'
                  : 'border-[#D2AA77]/30 bg-[#141210]/85'
            }`}
          >
            <img
              src={
                isRepaired
                  ? '/photos/icon-approved.png'
                  : isNotRepairable
                    ? '/photos/icon-blocked.png'
                    : '/photos/icon-repair.png'
              }
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#EDE3D5] sm:text-sm">
                {isRepaired
                  ? 'AI Content Repair Complete'
                  : isNotRepairable
                    ? 'Video Not Repairable — Permanently Blocked'
                    : 'AI Content Repair Plan'}
              </h4>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  isRepaired
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : isNotRepairable
                      ? 'border-red-500/30 bg-red-500/15 text-red-300'
                      : 'border-[#D2AA77]/35 bg-[#D2AA77]/15 text-[#E6C79C]'
                }`}
              >
                <Sparkles className="h-2.5 w-2.5" />
                {plan.status.replace(/_/g, ' ')}
              </span>
            </div>
            {plan.repairSummary && (
              <p className="mt-1 text-xs leading-relaxed text-[#C8B9A6]">
                {plan.repairSummary}
              </p>
            )}
          </div>
        </div>
      </div>

      {hasRepairedVideo && (
        <div className="mt-3.5 rounded-xl border border-emerald-500/25 bg-[#171513] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#EDE3D5]">
              <Video className="h-4 w-4 text-emerald-400" />
              <span>Repaired Video Output</span>
              {plan.repairedDurationSec !== null &&
                plan.repairedDurationSec !== undefined && (
                  <span className="rounded-md bg-[#26221D] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#C8B9A6]">
                    {formatDuration(plan.repairedDurationSec)}
                  </span>
                )}
              {plan.repairedFileSizeBytes !== null &&
                plan.repairedFileSizeBytes !== undefined && (
                  <span className="rounded-md bg-[#26221D] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#C8B9A6]">
                    {formatBytes(plan.repairedFileSizeBytes)}
                  </span>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await loadSignedUrl();
                  setLinkRefreshed(true);
                  window.setTimeout(() => setLinkRefreshed(false), 1500);
                }}
                disabled={loadingUrl}
                className={`cg-interactive-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:opacity-50 ${
                  linkRefreshed
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#EDE3D5]/18 bg-[#231F1B] text-[#EDE3D5] hover:border-[#D2AA77]/45'
                }`}
              >
                {linkRefreshed ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                ) : (
                  <RefreshCw className={`h-3 w-3 ${loadingUrl ? 'animate-spin' : ''}`} />
                )}
                {linkRefreshed ? 'Refreshed!' : 'Refresh Link'}
              </button>
              {signedDownloadUrl ? (
                <a
                  href={signedDownloadUrl}
                  download={downloadFileName}
                  onClick={() => {
                    setDownloadTriggered(true);
                    window.setTimeout(() => setDownloadTriggered(false), 1800);
                  }}
                  className={`cg-interactive-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                    downloadTriggered
                      ? 'bg-emerald-500 text-[#171513]'
                      : 'bg-[#D2AA77] text-[#171513] hover:bg-[#DFBC8E]'
                  }`}
                >
                  {downloadTriggered ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Download className="h-3 w-3" />
                  )}
                  {downloadTriggered ? 'Downloading...' : 'Download MP4'}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D2AA77]/40 px-3 py-1 text-[11px] font-bold text-[#171513] opacity-60"
                >
                  <Download className="h-3 w-3" />
                  Download MP4
                </button>
              )}
            </div>
          </div>

          <div className="mt-3">
            {loadingUrl ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[#EDE3D5]/18 bg-[#1E1B18] text-xs text-[#C8B9A6]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D2AA77]" />
                Loading repaired video preview...
              </div>
            ) : urlError ? (
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-300">
                {urlError}
              </div>
            ) : signedVideoUrl ? (
              <video
                src={signedVideoUrl}
                controls
                playsInline
                className={`w-full rounded-xl border border-[#EDE3D5]/12 bg-black ${
                  compact ? 'max-h-56' : 'max-h-80'
                }`}
              />
            ) : null}
          </div>
        </div>
      )}

      {(plan.visualRepairs.length > 0 || plan.audioRepairs.length > 0 || !isNotRepairable) && (
        <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
          <RepairStepsList
            title="Visual Frame Fixes"
            emptyLabel="No visual frame edits needed."
            items={plan.visualRepairs}
            variant="visual"
          />
          <RepairStepsList
            title="Audio Track Fixes"
            emptyLabel="No audio track edits needed."
            items={plan.audioRepairs}
            variant="audio"
          />
        </div>
      )}
    </div>
  );
}
