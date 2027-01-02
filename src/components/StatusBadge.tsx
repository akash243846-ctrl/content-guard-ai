import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { ModerationDecision, ProcessingState } from '../types';

type BadgeStatus =
  | ModerationDecision
  | ProcessingState
  | 'CONNECTED'
  | 'NOT CONNECTED'
  | 'PREVIEW MODE';

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: 'sm' | 'md';
}

const STATUS_STYLES: Record<
  BadgeStatus,
  { bg: string; text: string; border: string; icon: typeof CheckCircle2 }
> = {
  APPROVED: {
    bg: 'bg-emerald-500/14',
    text: 'text-emerald-300',
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
  },
  BLOCKED: {
    bg: 'bg-red-500/14',
    text: 'text-red-300',
    border: 'border-red-500/30',
    icon: XCircle,
  },
  'NEEDS REVIEW': {
    bg: 'bg-[#D2AA77]/16',
    text: 'text-[#E7C89E]',
    border: 'border-[#D2AA77]/35',
    icon: AlertTriangle,
  },
  FAILED: {
    bg: 'bg-[#EDE3D5]/8',
    text: 'text-[#C8B9A6]',
    border: 'border-[#EDE3D5]/20',
    icon: ShieldAlert,
  },
  PENDING: {
    bg: 'bg-[#D2AA77]/14',
    text: 'text-[#D2AA77]',
    border: 'border-[#D2AA77]/30',
    icon: Clock,
  },
  Uploaded: {
    bg: 'bg-[#D2AA77]/14',
    text: 'text-[#D2AA77]',
    border: 'border-[#D2AA77]/30',
    icon: Clock,
  },
  Queued: {
    bg: 'bg-[#D2AA77]/16',
    text: 'text-[#E7C89E]',
    border: 'border-[#D2AA77]/35',
    icon: Clock,
  },
  Processing: {
    bg: 'bg-[#D2AA77]/20',
    text: 'text-[#F0D6B2]',
    border: 'border-[#D2AA77]/45',
    icon: Clock,
  },
  Completed: {
    bg: 'bg-emerald-500/14',
    text: 'text-emerald-300',
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
  },
  Failed: {
    bg: 'bg-[#EDE3D5]/8',
    text: 'text-[#C8B9A6]',
    border: 'border-[#EDE3D5]/20',
    icon: ShieldAlert,
  },
  CONNECTED: {
    bg: 'bg-emerald-500/14',
    text: 'text-emerald-300',
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
  },
  'NOT CONNECTED': {
    bg: 'bg-[#EDE3D5]/8',
    text: 'text-[#C8B9A6]',
    border: 'border-[#EDE3D5]/20',
    icon: WifiOff,
  },
  'PREVIEW MODE': {
    bg: 'bg-[#EDE3D5]/8',
    text: 'text-[#C8B9A6]',
    border: 'border-[#EDE3D5]/20',
    icon: Clock,
  },
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  const Icon = style.icon;
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${style.bg} ${style.text} ${style.border} ${padding}`}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      {status}
    </span>
  );
}
