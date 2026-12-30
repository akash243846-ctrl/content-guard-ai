import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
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
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function GlassCard({
  children,
  hoverable = false,
  elevated = false,
  padding = 'md',
  className = '',
  ...rest
}: GlassCardProps) {
  const reducedMotion = useReducedMotionSafe();

  return (
    <motion.div
      whileHover={
        hoverable && !reducedMotion
          ? { y: -3, transition: { type: 'spring', stiffness: 320, damping: 24 } }
          : undefined
      }
      className={`rounded-2xl transition-shadow duration-200 ${
        elevated ? 'glass-card-elevated' : 'glass-surface'
      } ${hoverable ? 'hover:shadow-lg hover:shadow-[#2563EB]/8 hover:border-[#2563EB]/25' : ''} ${paddingMap[padding]} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
