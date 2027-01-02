import { motion, type HTMLMotionProps } from 'framer-motion';
import type { MouseEvent, ReactNode } from 'react';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode;
  hoverable?: boolean;
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function GlassCard({
  children,
  hoverable = false,
  elevated = false,
  padding = 'md',
  className = '',
  onMouseMove,
  ...rest
}: GlassCardProps) {
  const reducedMotion = useReducedMotionSafe();

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!reducedMotion) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      whileHover={
        hoverable && !reducedMotion
          ? {
              y: -4,
              scale: 1.006,
              transition: { type: 'spring', stiffness: 340, damping: 24 },
            }
          : undefined
      }
      className={`group relative overflow-hidden rounded-2xl transition-all duration-200 ${
        elevated ? 'glass-card-elevated' : 'glass-surface'
      } ${hoverable ? 'hover:border-[#D2AA77]/38 hover:shadow-2xl hover:shadow-black/55' : ''} ${paddingMap[padding]} ${className}`}
      {...rest}
    >
      {/* Subtle warm cursor spotlight gleam matching single upper-left studio light */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(360px circle at var(--mx, 20%) var(--my, 20%), rgba(210, 170, 119, 0.085), transparent 65%)',
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
