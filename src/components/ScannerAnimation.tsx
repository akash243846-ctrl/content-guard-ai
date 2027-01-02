import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Radar,
  ShieldAlert,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import type { ProcessingState } from '../types';
import { StatusBadge } from './StatusBadge';

interface ScannerAnimationProps {
  state: ProcessingState | 'Idle' | 'VisualPreview';
  progress?: number;
  statusMessage?: string;
  isVisualPreviewOnly?: boolean;
}

export function ScannerAnimation({
  state,
  progress = 0,
  statusMessage,
  isVisualPreviewOnly = false,
}: ScannerAnimationProps) {
  const reducedMotion = useReducedMotionSafe();
  const activeScanning =
    state === 'Processing' || state === 'Queued' || state === 'VisualPreview';

  const ringRadius = 54;
  const circumference = 2 * Math.PI * ringRadius;
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const strokeOffset =
    circumference - (clampedProgress / 100) * circumference;

  const badgeStatus =
    state === 'Idle'
      ? 'NOT CONNECTED'
      : state === 'VisualPreview'
        ? 'PREVIEW MODE'
        : state;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#EDE3D5]/14 bg-[#191613]/72 p-6 shadow-xl shadow-black/45 backdrop-blur-xl">
      {/* Moving horizontal scanning laser beam when active */}
      {activeScanning && !reducedMotion && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
          <div className="animate-scan-beam absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#D2AA77] to-transparent" />
        </div>
      )}

      {/* Header bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[#D2AA77]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#EDE3D5]">
            ContentGuard Scan Telemetry
          </span>
        </div>
        <StatusBadge status={badgeStatus} size="sm" />
      </div>

      {/* Central Radar & Progress Ring */}
      <div className="relative z-10 my-6 flex flex-col items-center justify-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border border-dashed border-[#D2AA77]/35 ${
              activeScanning && !reducedMotion ? 'animate-radar-sweep' : ''
            }`}
          />

          <div
            className={`absolute inset-3 rounded-full border border-dotted border-[#EDE3D5]/25 ${
              activeScanning && !reducedMotion ? 'animate-radar-counter' : ''
            }`}
          />

          {activeScanning && !reducedMotion && (
            <div
              className="animate-radar-sweep absolute inset-4 rounded-full opacity-35"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(210,170,119,0.45) 0deg, rgba(237,227,213,0.18) 55deg, transparent 115deg)',
              }}
            />
          )}

          {/* Animated SVG Progress Ring */}
          <svg
            viewBox="0 0 132 132"
            className="h-36 w-36 -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="scannerRingGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#EDE3D5" />
                <stop offset="50%" stopColor="#D2AA77" />
                <stop offset="100%" stopColor="#A68253" />
              </linearGradient>
            </defs>
            <circle
              cx="66"
              cy="66"
              r={ringRadius}
              stroke="rgba(237,227,213,0.12)"
              strokeWidth="7"
              fill="rgba(23,21,19,0.9)"
            />
            <circle
              cx="66"
              cy="66"
              r={ringRadius}
              stroke="url(#scannerRingGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="transition-all duration-300"
            />
          </svg>

          {/* Center icon indicator */}
          <motion.div
            animate={
              activeScanning && !reducedMotion
                ? { scale: [1, 1.07, 1] }
                : undefined
            }
            transition={{ repeat: Infinity, duration: 2 }}
            className="absolute flex h-20 w-20 flex-col items-center justify-center rounded-full border border-[#EDE3D5]/16 bg-[#1E1B18] shadow-lg shadow-black/50"
          >
            {state === 'Completed' ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            ) : state === 'Failed' ? (
              <WifiOff className="h-7 w-7 text-[#C8B9A6]" />
            ) : state === 'VisualPreview' ? (
              <Eye className="h-7 w-7 text-[#D2AA77]" />
            ) : (
              <Sparkles className="h-7 w-7 text-[#D2AA77]" />
            )}
            <span className="mt-1 font-mono text-xs font-bold text-[#EDE3D5]">
              {clampedProgress}%
            </span>
          </motion.div>

          <span
            className={`absolute top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full ${
              activeScanning ? 'bg-[#D2AA77]' : 'bg-[#EDE3D5]/20'
            }`}
          />
          <span
            className={`absolute bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full ${
              activeScanning ? 'bg-[#EDE3D5]' : 'bg-[#EDE3D5]/20'
            }`}
          />
        </div>

        {/* Status Message */}
        <p className="mt-3 text-center text-sm font-semibold text-[#EDE3D5]">
          {state === 'Idle' && 'Ready for Content Validation'}
          {state === 'Uploaded' && 'Content Validated & Uploaded'}
          {state === 'Queued' && 'Queued for AI Analysis'}
          {state === 'Processing' && 'Analyzing Frames, Audio & Text'}
          {state === 'Completed' && 'Analysis Completed'}
          {state === 'Failed' && 'Service Temporarily Unavailable'}
          {state === 'VisualPreview' && 'Scanner Preview Active'}
        </p>
        <p className="mt-1 max-w-sm text-center text-xs leading-relaxed text-[#C8B9A6]">
          {statusMessage ??
            'Select content and trigger validation to inspect Approved, Blocked, or Repaired status.'}
        </p>
      </div>

      {/* Processing pipeline state pills */}
      <div className="relative z-10 grid grid-cols-5 gap-1.5 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-2">
        {(
          ['Uploaded', 'Queued', 'Processing', 'Completed', 'Failed'] as const
        ).map((step) => {
          const isCurrent = state === step;
          return (
            <div
              key={step}
              className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition-colors ${
                isCurrent
                  ? step === 'Failed'
                    ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30'
                    : 'bg-[#D2AA77]/18 text-[#D2AA77] ring-1 ring-[#D2AA77]/35'
                  : 'text-[#9C8E7D]'
              }`}
            >
              {step}
            </div>
          );
        })}
      </div>

      {isVisualPreviewOnly && (
        <div className="relative z-10 mt-3 flex items-center gap-2 rounded-xl border border-[#D2AA77]/30 bg-[#D2AA77]/10 px-3 py-2 text-[11px] font-medium text-[#E6C79C]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            Visual animation preview only — upload real media to view live
            moderation results.
          </span>
        </div>
      )}

      {state === 'Failed' && !isVisualPreviewOnly && (
        <div className="relative z-10 mt-3 flex items-center gap-2 rounded-xl border border-[#EDE3D5]/15 bg-[#231F1B] px-3 py-2 text-[11px] font-medium text-[#C8B9A6]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#D2AA77]" />
          <span>
            The analysis request could not be completed. Please try again in a
            moment or check your network connection.
          </span>
        </div>
      )}
    </div>
  );
}
