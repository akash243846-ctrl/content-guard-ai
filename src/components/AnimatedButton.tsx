import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'lowkey'
  | 'lowkey-ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AnimatedButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  success?: boolean;
  successText?: string;
  flashSuccessOnClick?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  // Warm crystal gold CTA matching low-key studio theme
  primary:
    'bg-[#D2AA77] hover:bg-[#DFBC8E] text-[#171513] border border-[#EDE3D5]/25 shadow-none',
  secondary:
    'bg-[#26221D] hover:bg-[#312C25] text-[#EDE3D5] border border-[#EDE3D5]/18 shadow-none',
  outline:
    'bg-[#1E1B18]/85 hover:bg-[#272320] text-[#EDE3D5] border border-[#EDE3D5]/24 hover:border-[#D2AA77]/50 shadow-none backdrop-blur-md',
  ghost:
    'bg-transparent hover:bg-[#EDE3D5]/10 text-[#EDE3D5] border border-transparent',
  danger:
    'bg-[#B91C1C] hover:bg-[#991B1B] text-[#EDE3D5] border border-[#EF4444]/30 shadow-none',
  lowkey:
    'bg-[#D2AA77] hover:bg-[#DFBC8E] text-[#171513] border border-[#EDE3D5]/25 shadow-none',
  'lowkey-ghost':
    'bg-[#1E1B18]/85 hover:bg-[#272320] text-[#EDE3D5] border border-[#EDE3D5]/25 shadow-none',
};

// Aligned strictly to 8px grid multiples (16, 24, 32, 48)
const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 py-2 text-xs gap-2 rounded-xl',
  md: 'min-h-[48px] px-6 py-2 text-sm gap-2 rounded-2xl',
  lg: 'min-h-[56px] px-8 py-4 text-base gap-3 rounded-2xl',
};

export function AnimatedButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  success: controlledSuccess = false,
  successText = 'Done',
  flashSuccessOnClick = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  onClick,
  ...rest
}: AnimatedButtonProps) {
  const reducedMotion = useReducedMotionSafe();
  const [transientSuccess, setTransientSuccess] = useState(false);
  const isSuccess = controlledSuccess || transientSuccess;
  const isDisabled = disabled || loading;

  useEffect(() => {
    if (!transientSuccess) return;
    const timer = window.setTimeout(() => setTransientSuccess(false), 1600);
    return () => window.clearTimeout(timer);
  }, [transientSuccess]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (flashSuccessOnClick && !isDisabled) {
      setTransientSuccess(true);
    }
    onClick?.(event);
  };

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      onClick={handleClick}
      whileHover={
        isDisabled || reducedMotion ? undefined : { y: -2, scale: 1.02 }
      }
      whileTap={
        isDisabled || reducedMotion ? undefined : { y: 1, scale: 0.96 }
      }
      transition={{ type: 'spring', stiffness: 460, damping: 26 }}
      className={`group relative inline-flex items-center justify-center overflow-hidden font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D2AA77] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171513] disabled:pointer-events-none disabled:opacity-55 ${
        isSuccess
          ? 'border border-[#16A34A]/30 bg-[#16A34A] text-white shadow-none'
          : variantClasses[variant]
      } ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {/* Subtle specular sheen sweep on hover */}
      {!reducedMotion && !isDisabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 group-hover:translate-x-full"
        />
      )}

      {isSuccess ? (
        <>
          <motion.span
            initial={reducedMotion ? undefined : { scale: 0.4, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="inline-flex items-center justify-center"
          >
            <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          </motion.span>
          <span>{successText}</span>
        </>
      ) : (
        <>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            leftIcon
          )}
          <span>{children}</span>
          {!loading && rightIcon}
        </>
      )}
    </motion.button>
  );
}
