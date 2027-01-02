import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'default' | 'lowkey';
}

export function BrandLogo({
  to = '/',
  compact = false,
  showTagline = false,
  size = 'md',
}: BrandLogoProps) {
  const reducedMotion = useReducedMotionSafe();

  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  };

  const content = (
    <motion.div
      className="group inline-flex items-center gap-3 select-none"
      whileHover={reducedMotion ? undefined : { scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      <div
        className={`relative flex items-center justify-center rounded-xl border border-[#EDE3D5]/22 bg-[#1E1B18] p-0 shadow-none transition-colors duration-300 group-hover:border-[#D2AA77]/50 ${iconSizes[size]}`}
      >
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10.5px] bg-[#171513]">
          <svg
            viewBox="0 0 36 36"
            className="relative h-[74%] w-[74%]"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="cgShieldGradStudio"
                x1="4"
                y1="3"
                x2="32"
                y2="33"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#EDE3D5" />
                <stop offset="65%" stopColor="#D2AA77" />
                <stop offset="100%" stopColor="#A78458" />
              </linearGradient>
            </defs>
            <path
              d="M18 3L5.5 8.2V16.8C5.5 24.6 10.8 31.4 18 33.5C25.2 31.4 30.5 24.6 30.5 16.8V8.2L18 3Z"
              stroke="url(#cgShieldGradStudio)"
              strokeWidth="2.3"
              fill="url(#cgShieldGradStudio)"
              fillOpacity="0.12"
            />
            <path
              d="M18 10.5V15.2M18 20.8V25.5M12.5 14.5L16.2 16.8M23.5 14.5L19.8 16.8M12.5 21.5L16.2 19.2M23.5 21.5L19.8 19.2"
              stroke="url(#cgShieldGradStudio)"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <circle cx="18" cy="18" r="2.9" fill="#D2AA77" />
            <circle cx="12.2" cy="14.2" r="1.3" fill="#EDE3D5" />
            <circle cx="23.8" cy="14.2" r="1.3" fill="#EDE3D5" />
            <circle cx="12.2" cy="21.8" r="1.3" fill="#D2AA77" />
            <circle cx="23.8" cy="21.8" r="1.3" fill="#EDE3D5" />
          </svg>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span
              className={`font-bold tracking-tight text-[#EDE3D5] ${titleSizes[size]}`}
            >
              ContentGuard
            </span>
            <span className="rounded-md bg-[#D2AA77] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#171513]">
              AI
            </span>
          </div>
          {showTagline && (
            <span className="text-[11px] font-medium text-[#C8B9A6]">
              Intelligent Protection for Your Digital World.
            </span>
          )}
        </div>
      )}
    </motion.div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="inline-flex rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D2AA77]"
        aria-label="ContentGuard AI Home"
      >
        {content}
      </Link>
    );
  }

  return content;
}
