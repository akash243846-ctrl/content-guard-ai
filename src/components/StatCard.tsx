import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { StatusBadge } from './StatusBadge';

interface StatCardProps {
  title: string;
  value: number;
  suffix?: string;
  subtitle: string;
  icon: ReactNode;
  accentGradient?: string;
  iconBgClass?: string;
  isDemoData?: boolean;
}

export function StatCard({
  title,
  value,
  suffix = '',
  subtitle,
  icon,
  accentGradient = 'from-[#2563EB] to-[#7C3AED]',
  iconBgClass = 'bg-[#2563EB]/10 text-[#2563EB]',
  isDemoData = false,
}: StatCardProps) {
  const animated = useAnimatedCounter(Math.round(value));
  const reducedMotion = useReducedMotionSafe();

  const displayVal = Number.isInteger(value)
    ? animated.toLocaleString()
    : value.toFixed(1);

  return (
    <motion.article
      whileHover={
        reducedMotion
          ? undefined
          : { y: -4, transition: { type: 'spring', stiffness: 320, damping: 24 } }
      }
      className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all duration-200 hover:border-[#2563EB]/30 hover:shadow-lg hover:shadow-[#2563EB]/8"
    >
      {/* Top gradient accent stripe */}
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accentGradient} opacity-80 transition-opacity group-hover:opacity-100`}
      />

      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconBgClass}`}
        >
          {icon}
        </div>
        {isDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          {title}
        </p>
        <p className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#0F172A]">
          {displayVal}
          {suffix}
        </p>
        <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>
      </div>
    </motion.article>
  );
}
