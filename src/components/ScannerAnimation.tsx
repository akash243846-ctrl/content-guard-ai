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
    <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF2FF]/65 p-6 shadow-xs">
      {/* Moving horizontal scanning laser beam when active */}
      {activeScanning && !reducedMotion && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
          <div className="animate-scan-beam absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#06B6D4] to-transparent shadow-[0_0_16px_2px_rgba(6,182,212,0.55)]" />
        </div>
      )}

      {/* Header bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
            ContentGuard Scan Telemetry
          </span>
        </div>
        <StatusBadge status={badgeStatus} size="sm" />
      </div>

      {/* Central Radar & Progress Ring */}
      <div className="relative z-10 my-6 flex flex-col items-center justify-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          {/* Outer rotating circular scanner */}
          <div
            className={`absolute inset-0 rounded-full border border-dashed border-[#2563EB]/30 ${
              activeScanning && !reducedMotion ? 'animate-radar-sweep' : ''
            }`}
          />

          {/* Counter-rotating violet ring */}
          <div
            className={`absolute inset-3 rounded-full border border-dotted border-[#7C3AED]/35 ${
              activeScanning && !reducedMotion ? 'animate-radar-counter' : ''
            }`}
          />

          {/* Radar sweep conical sector */}
          {activeScanning && !reducedMotion && (
            <div
              className="animate-radar-sweep absolute inset-4 rounded-full opacity-35"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(37,99,235,0.42) 0deg, rgba(6,182,212,0.22) 55deg, transparent 115deg)',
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
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="50%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <circle
              cx="66"
              cy="66"
              r={ringRadius}
              stroke="#E2E8F0"
              strokeWidth="7"
              fill="rgba(255,255,255,0.9)"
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
            className="absolute flex h-20 w-20 flex-col items-center justify-center rounded-full bg-white shadow-md shadow-[#2563EB]/10 ring-1 ring-[#E2E8F0]"
          >
            {state === 'Completed' ? (
              <CheckCircle2 className="h-7 w-7 text-[#16A34A]" />
            ) : state === 'Failed' ? (
              <WifiOff className="h-7 w-7 text-[#64748B]" />
            ) : state === 'VisualPreview' ? (
              <Eye className="h-7 w-7 text-[#2563EB]" />
            ) : (
              <Sparkles className="h-7 w-7 text-[#2563EB]" />
            )}
            <span className="mt-1 font-mono text-xs font-bold text-[#0F172A]">
              {clampedProgress}%
            </span>
          </motion.div>

          {/* Glowing blue scanning indicators on perimeter */}
          <span
            className={`absolute top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full ${
              activeScanning
                ? 'bg-[#06B6D4] shadow-[0_0_10px_#06B6D4]'
                : 'bg-[#CBD5E1]'
            }`}
          />
          <span
            className={`absolute bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full ${
              activeScanning
                ? 'bg-[#2563EB] shadow-[0_0_10px_#2563EB]'
                : 'bg-[#CBD5E1]'
            }`}
          />
        </div>

        {/* Status Message */}
        <p className="mt-3 text-center text-sm font-semibold text-[#0F172A]">
          {state === 'Idle' && 'Ready for Content Validation'}
          {state === 'Uploaded' && 'Content Validated & Staged Locally'}
          {state === 'Queued' && 'Queued for Backend Dispatch'}
          {state === 'Processing' && 'Scanner Pipeline Active'}
          {state === 'Completed' && 'Pipeline Stage Completed'}
          {state === 'Failed' && 'Backend Connection Required'}
          {state === 'VisualPreview' && 'Scanner Animation Preview Active'}
        </p>
        <p className="mt-1 max-w-sm text-center text-xs leading-relaxed text-[#64748B]">
          {statusMessage ??
            'Select content and trigger validation. Live AI classification activates once your moderation API backend is connected.'}
        </p>
      </div>

      {/* Processing pipeline state pills */}
      <div className="relative z-10 grid grid-cols-5 gap-1.5 rounded-xl border border-[#E2E8F0] bg-white/90 p-2">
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
                    ? 'bg-[#DC2626]/10 text-[#DC2626] ring-1 ring-[#DC2626]/25'
                    : 'bg-[#2563EB]/10 text-[#2563EB] ring-1 ring-[#2563EB]/25'
                  : 'text-[#94A3B8]'
              }`}
            >
              {step}
            </div>
          );
        })}
      </div>

      {isVisualPreviewOnly && (
        <div className="relative z-10 mt-3 flex items-center gap-2 rounded-xl border border-[#D97706]/25 bg-[#D97706]/8 px-3 py-2 text-[11px] font-medium text-[#B45309]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            Visual animation preview only — no real AI inference or moderation
            decision is generated without a connected backend.
          </span>
        </div>
      )}

      {state === 'Failed' && !isVisualPreviewOnly && (
        <div className="relative z-10 mt-3 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2 text-[11px] font-medium text-[#475569]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
          <span>
            Actual processing decisions come strictly from backend responses.
            Connect an API endpoint under API Integration to enable live scans.
          </span>
        </div>
      )}
    </div>
  );
}
