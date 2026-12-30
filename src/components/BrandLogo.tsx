import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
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
        className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#7C3AED] p-[1.5px] shadow-md shadow-[#2563EB]/20 transition-shadow duration-300 group-hover:shadow-lg group-hover:shadow-[#7C3AED]/25 ${iconSizes[size]}`}
      >
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10.5px] bg-white">
          <div className="absolute inset-0 bg-gradient-to-br from-[#2563EB]/10 via-transparent to-[#7C3AED]/15 opacity-80 transition-opacity group-hover:opacity-100" />
          <svg
            viewBox="0 0 36 36"
            className="relative h-[74%] w-[74%]"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="cgShieldGrad"
                x1="4"
                y1="3"
                x2="32"
                y2="33"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="55%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            {/* Outer Security Shield */}
            <path
              d="M18 3L5.5 8.2V16.8C5.5 24.6 10.8 31.4 18 33.5C25.2 31.4 30.5 24.6 30.5 16.8V8.2L18 3Z"
              stroke="url(#cgShieldGrad)"
              strokeWidth="2.3"
              fill="url(#cgShieldGrad)"
              fillOpacity="0.08"
            />
            {/* AI Neural Circuit Lines */}
            <path
              d="M18 10.5V15.2M18 20.8V25.5M12.5 14.5L16.2 16.8M23.5 14.5L19.8 16.8M12.5 21.5L16.2 19.2M23.5 21.5L19.8 19.2"
              stroke="url(#cgShieldGrad)"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            {/* Core AI Eye/Node */}
            <circle cx="18" cy="18" r="2.7" fill="url(#cgShieldGrad)" />
            <circle cx="12.2" cy="14.2" r="1.3" fill="#2563EB" />
            <circle cx="23.8" cy="14.2" r="1.3" fill="#7C3AED" />
            <circle cx="12.2" cy="21.8" r="1.3" fill="#06B6D4" />
            <circle cx="23.8" cy="21.8" r="1.3" fill="#2563EB" />
          </svg>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold tracking-tight text-[#0F172A] ${titleSizes[size]}`}
            >
              ContentGuard
            </span>
            <span className="rounded-md bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              AI
            </span>
          </div>
          {showTagline && (
            <span className="text-[11px] font-medium text-[#64748B]">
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
        className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
        aria-label="ContentGuard AI Home"
      >
        {content}
      </Link>
    );
  }

  return content;
}
