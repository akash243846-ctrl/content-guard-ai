import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { pageTransitionVariants } from '../animations/variants';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTransition({
  children,
  className = '',
}: PageTransitionProps) {
  const reducedMotion = useReducedMotionSafe();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={className}
    >
      {children}
    </motion.div>
  );
}
