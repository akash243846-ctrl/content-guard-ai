import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { AnimatedButton } from './AnimatedButton';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#EDE3D5]/20 bg-[#1E1B18]/85 px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D2AA77]/25 bg-[#272320] text-[#D2AA77]">
        {icon ?? <ShieldCheck className="h-7 w-7" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-bold text-[#EDE3D5] sm:text-lg">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#C8B9A6]">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <AnimatedButton onClick={onAction} size="sm">
              {actionLabel}
            </AnimatedButton>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <AnimatedButton
              variant="outline"
              onClick={onSecondaryAction}
              size="sm"
            >
              {secondaryActionLabel}
            </AnimatedButton>
          )}
        </div>
      )}
    </motion.div>
  );
}
