import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type {
  CrossModalConsistency,
  CrossModalRecommendation,
  CrossModalReport,
} from '../types';

interface CrossModalReportCardProps {
  report: CrossModalReport;
  compact?: boolean;
}

function getConsistencyBadge(consistency: CrossModalConsistency) {
  if (consistency === 'CONSISTENT') {
    return {
      label: 'AUDIO & VISUAL CONSISTENT',
      cls: 'border-emerald-500/30 bg-emerald-500/14 text-emerald-300',
    };
  }
  if (consistency === 'CONTRADICTORY') {
    return {
      label: 'AUDIO-VISUAL MISMATCH',
      cls: 'border-red-500/35 bg-red-500/14 text-red-300',
    };
  }
  if (consistency === 'PARTIAL_INPUT') {
    return {
      label: 'PARTIAL STREAM CONTEXT',
      cls: 'border-[#D2AA77]/35 bg-[#D2AA77]/14 text-[#E6C79C]',
    };
  }
  return {
    label: 'UNCLEAR CONTEXT',
    cls: 'border-[#EDE3D5]/18 bg-[#EDE3D5]/8 text-[#C8B9A6]',
  };
}

function getRecommendationStyle(rec: CrossModalRecommendation) {
  if (rec === 'APPROVED') {
    return {
      label: 'ADVISORY: APPROVED',
      cls: 'border-emerald-500/30 bg-emerald-500/14 text-emerald-300',
      iconSrc: '/photos/icon-approved.png',
    };
  }
  if (rec === 'BLOCKED') {
    return {
      label: 'ADVISORY: BLOCKED',
      cls: 'border-red-500/35 bg-red-500/14 text-red-300',
      iconSrc: '/photos/icon-blocked.png',
    };
  }
  return {
    label: 'ADVISORY: NEEDS REVIEW',
    cls: 'border-[#D2AA77]/35 bg-[#D2AA77]/14 text-[#E6C79C]',
    iconSrc: '/photos/icon-repair.png',
  };
}

export function CrossModalInlineBadge({ report }: { report?: CrossModalReport | null }) {
  if (!report) return null;

  const isMismatch = report.audioVisualConsistency === 'CONTRADICTORY';
  const isConsistent = report.audioVisualConsistency === 'CONSISTENT';

  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
          isConsistent
            ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
            : isMismatch
              ? 'border-red-500/30 bg-red-500/12 text-red-300'
              : 'border-[#D2AA77]/30 bg-[#D2AA77]/12 text-[#E6C79C]'
        }`}
      >
        Context: {report.audioVisualConsistency.replace(/_/g, ' ')}
      </span>
      {report.falsePositiveLikely && (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#D2AA77]/35 bg-[#D2AA77]/14 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#D2AA77]">
          False-Positive Alert
        </span>
      )}
    </div>
  );
}

export function CrossModalReportCard({
  report,
  compact = false,
}: CrossModalReportCardProps) {
  const consistencyBadge = getConsistencyBadge(report.audioVisualConsistency);
  const recStyle = getRecommendationStyle(report.contextualRecommendation);
  const confidencePct =
    report.confidenceScore !== null && report.confidenceScore !== undefined
      ? `${Math.round(report.confidenceScore * 100)}%`
      : '—';

  return (
    <div
      className={`rounded-2xl border border-[#EDE3D5]/14 bg-[#191613]/82 backdrop-blur-xl ${
        compact ? 'mt-3 p-3.5' : 'p-5'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#141210]/90 p-1">
            <img
              src={recStyle.iconSrc}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#EDE3D5] sm:text-sm">
                Cross-Modal Context Intelligence
              </h4>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${consistencyBadge.cls}`}
              >
                {consistencyBadge.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#C8B9A6]">
              Combined visual scene &amp; spoken audio context analysis
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold tracking-wide ${recStyle.cls}`}
        >
          {recStyle.label}
        </span>
      </div>

      {/* Scene Context */}
      {report.sceneContext && (
        <div className="mt-3.5 rounded-xl border border-[#EDE3D5]/10 bg-[#151311] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#D2AA77]">
            Scene Context
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#EDE3D5] sm:text-sm">
            {report.sceneContext}
          </p>
        </div>
      )}

      {/* Telemetry Row */}
      <div className="mt-3 grid gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#151311] px-3 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
            Contextual Risk
          </span>
          <p className="mt-0.5 text-xs font-bold text-[#EDE3D5] sm:text-sm">
            {report.contextualRiskLevel}
          </p>
        </div>

        <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#151311] px-3 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
            Confidence
          </span>
          <p className="mt-0.5 font-mono text-xs font-bold text-[#EDE3D5] sm:text-sm">
            {confidencePct}
          </p>
        </div>

        <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#151311] px-3 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
            False-Positive Check
          </span>
          <p
            className={`mt-0.5 text-xs font-bold sm:text-sm ${
              report.falsePositiveLikely ? 'text-[#D2AA77]' : 'text-emerald-300'
            }`}
          >
            {report.falsePositiveLikely ? 'Likely False Positive' : 'Context Confirmed'}
          </p>
        </div>

        <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#151311] px-3 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
            Analysis Status
          </span>
          <p className="mt-0.5 text-xs font-bold text-[#EDE3D5] sm:text-sm">
            {report.status.replace(/_/g, ' ')}
          </p>
        </div>
      </div>

      {/* False Positive Explanation Banner */}
      {report.falsePositiveLikely && report.falsePositiveReason && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#D2AA77]/35 bg-[#D2AA77]/12 p-3 text-xs text-[#E6C79C]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D2AA77]" />
          <div>
            <p className="font-bold text-[#EDE3D5]">
              Potential False-Positive Flagged for Context
            </p>
            <p className="mt-0.5 leading-relaxed">{report.falsePositiveReason}</p>
          </div>
        </div>
      )}

      {/* Mismatches / Contradictions */}
      {report.mismatchesDetected.length > 0 && (
        <div className="mt-3 rounded-xl border border-red-500/25 bg-red-500/8 p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-red-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            Audio-Visual Mismatches Detected
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-red-200/90">
            {report.mismatchesDetected.map((mismatch, idx) => (
              <li key={idx}>{mismatch}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Reasoning */}
      {report.reasoning && (
        <div className="mt-3 rounded-xl border border-[#EDE3D5]/10 bg-[#151311] p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C8B9A6]">
            {report.contextualRecommendation === 'APPROVED' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-[#D2AA77]" />
            )}
            Contextual Reasoning
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#D6C7B3]">
            {report.reasoning}
          </p>
        </div>
      )}
    </div>
  );
}
