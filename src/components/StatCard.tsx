import { motion } from 'framer-motion';
import type { MouseEvent, ReactNode } from 'react';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface StatCardProps {
  title: string;
  value: number;
  suffix?: string;
  subtitle: string;
  icon: ReactNode;
  accentGradient?: string;
  iconBgClass?: string;
}

export function StatCard({
  title,
  value,
  suffix = '',
  subtitle,
  icon,
  accentGradient = 'from-[#D2AA77] via-[#B58C5A] to-[#EDE3D5]',
  iconBgClass = 'bg-[#26221D]/90 text-[#D2AA77] border border-[#EDE3D5]/14',
}: StatCardProps) {
  const animated = useAnimatedCounter(Math.round(value));
  const reducedMotion = useReducedMotionSafe();

  const displayVal = Number.isInteger(value)
    ? animated.toLocaleString()
    : value.toFixed(1);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.article
      onMouseMove={handleMouseMove}
      whileHover={
        reducedMotion
          ? undefined
          : { y: -4, transition: { type: 'spring', stiffness: 320, damping: 24 } }
      }
      className="group relative overflow-hidden rounded-2xl border border-[#EDE3D5]/12 bg-[#1B1815]/78 p-6 shadow-xl shadow-black/45 backdrop-blur-xl transition-all duration-200 hover:border-[#D2AA77]/42"
    >
      {/* Top hairline light edge */}
      <div
        className={`absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r ${accentGradient} opacity-65 transition-opacity group-hover:opacity-100`}
      />

      {/* Cursor-reactive warm studio sheen */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(280px circle at var(--mx, 15%) var(--my, 15%), rgba(210, 170, 119, 0.10), transparent 65%)',
          }}
        />
      )}

      <div className="relative z-10 flex items-start justify-between gap-4">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${iconBgClass}`}
        >
          {icon}
        </div>
      </div>

      <div className="relative z-10 mt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#C8B9A6]">
          {title}
        </p>
        <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#EDE3D5]">
          {displayVal}
          {suffix}
        </p>
        <p className="mt-2 text-xs text-[#A79986]">{subtitle}</p>
      </div>
    </motion.article>
  );
}
