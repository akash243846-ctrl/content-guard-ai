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
  | 'DEMO DATA'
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
    bg: 'bg-[#16A34A]/10',
    text: 'text-[#16A34A]',
    border: 'border-[#16A34A]/25',
    icon: CheckCircle2,
  },
  BLOCKED: {
    bg: 'bg-[#DC2626]/10',
    text: 'text-[#DC2626]',
    border: 'border-[#DC2626]/25',
    icon: XCircle,
  },
  'NEEDS REVIEW': {
    bg: 'bg-[#D97706]/10',
    text: 'text-[#D97706]',
    border: 'border-[#D97706]/25',
    icon: AlertTriangle,
  },
  FAILED: {
    bg: 'bg-[#64748B]/12',
    text: 'text-[#475569]',
    border: 'border-[#64748B]/25',
    icon: ShieldAlert,
  },
  PENDING: {
    bg: 'bg-[#2563EB]/10',
    text: 'text-[#2563EB]',
    border: 'border-[#2563EB]/25',
    icon: Clock,
  },
  Uploaded: {
    bg: 'bg-[#2563EB]/10',
    text: 'text-[#2563EB]',
    border: 'border-[#2563EB]/25',
    icon: Clock,
  },
  Queued: {
    bg: 'bg-[#7C3AED]/10',
    text: 'text-[#7C3AED]',
    border: 'border-[#7C3AED]/25',
    icon: Clock,
  },
  Processing: {
    bg: 'bg-[#06B6D4]/12',
    text: 'text-[#0891B2]',
    border: 'border-[#06B6D4]/30',
    icon: Clock,
  },
  Completed: {
    bg: 'bg-[#16A34A]/10',
    text: 'text-[#16A34A]',
    border: 'border-[#16A34A]/25',
    icon: CheckCircle2,
  },
  Failed: {
    bg: 'bg-[#64748B]/12',
    text: 'text-[#475569]',
    border: 'border-[#64748B]/25',
    icon: ShieldAlert,
  },
  CONNECTED: {
    bg: 'bg-[#16A34A]/10',
    text: 'text-[#16A34A]',
    border: 'border-[#16A34A]/25',
    icon: CheckCircle2,
  },
  'NOT CONNECTED': {
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#64748B]',
    border: 'border-[#CBD5E1]',
    icon: WifiOff,
  },
  'DEMO DATA': {
    bg: 'bg-[#7C3AED]/10',
    text: 'text-[#7C3AED]',
    border: 'border-[#7C3AED]/25',
    icon: AlertTriangle,
  },
  'PREVIEW MODE': {
    bg: 'bg-[#2563EB]/10',
    text: 'text-[#2563EB]',
    border: 'border-[#2563EB]/25',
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
