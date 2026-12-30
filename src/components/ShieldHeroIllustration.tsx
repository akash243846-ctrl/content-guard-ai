import { motion } from 'framer-motion';
import {
  FileText,
  Image as ImageIcon,
  Mic,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

export function ShieldHeroIllustration() {
  const reducedMotion = useReducedMotionSafe();

  const floatAnim = (delay = 0, yOffset = 8) =>
    reducedMotion
      ? undefined
      : {
          y: [0, -yOffset, 0],
          transition: {
            duration: 5.2,
            delay,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };

  return (
    <div className="relative mx-auto flex h-[430px] w-full max-w-[540px] items-center justify-center select-none sm:h-[470px]">
      {/* Blue & Violet Ambient Gradient Orbs */}
      <div className="animate-float-orb pointer-events-none absolute top-6 left-8 h-52 w-52 rounded-full bg-[#2563EB]/16 blur-3xl" />
      <div className="animate-float-orb-delayed pointer-events-none absolute right-6 bottom-6 h-56 w-56 rounded-full bg-[#7C3AED]/16 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#06B6D4]/14 blur-2xl" />

      {/* Subtle Floating Background Particles */}
      {[
        { top: '14%', left: '22%', size: 'h-2 w-2', color: 'bg-[#2563EB]/45', delay: '0s' },
        { top: '22%', left: '78%', size: 'h-2.5 w-2.5', color: 'bg-[#7C3AED]/45', delay: '1.2s' },
        { top: '74%', left: '18%', size: 'h-2 w-2', color: 'bg-[#06B6D4]/55', delay: '2.1s' },
        { top: '80%', left: '82%', size: 'h-2 w-2', color: 'bg-[#2563EB]/40', delay: '0.7s' },
        { top: '48%', left: '8%', size: 'h-1.5 w-1.5', color: 'bg-[#7C3AED]/40', delay: '1.7s' },
        { top: '42%', left: '92%', size: 'h-1.5 w-1.5', color: 'bg-[#06B6D4]/50', delay: '2.6s' },
      ].map((p, idx) => (
        <span
          key={idx}
          style={{ top: p.top, left: p.left, animationDelay: p.delay }}
          className={`animate-float-particle pointer-events-none absolute rounded-full ${p.size} ${p.color}`}
        />
      ))}

      {/* Animated SVG Connection Lines & Scanner Orbits */}
      <svg
        viewBox="0 0 500 440"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="heroLineGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Orbital concentric radar rings */}
        <circle
          cx="250"
          cy="220"
          r="155"
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
        <circle
          cx="250"
          cy="220"
          r="112"
          stroke="#2563EB"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="4 5"
        />

        {/* Animated Connection Paths from 4 Content Nodes to Central Shield */}
        <motion.path
          d="M 105 110 C 165 130, 195 165, 222 195"
          stroke="url(#heroLineGrad)"
          strokeWidth="2"
          strokeDasharray="6 6"
          animate={reducedMotion ? undefined : { strokeDashoffset: [24, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 395 105 C 335 130, 305 165, 278 195"
          stroke="url(#heroLineGrad)"
          strokeWidth="2"
          strokeDasharray="6 6"
          animate={reducedMotion ? undefined : { strokeDashoffset: [24, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 105 330 C 165 305, 195 275, 222 245"
          stroke="url(#heroLineGrad)"
          strokeWidth="2"
          strokeDasharray="6 6"
          animate={reducedMotion ? undefined : { strokeDashoffset: [24, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 395 328 C 335 305, 305 275, 278 245"
          stroke="url(#heroLineGrad)"
          strokeWidth="2"
          strokeDasharray="6 6"
          animate={reducedMotion ? undefined : { strokeDashoffset: [24, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
        />
      </svg>

      {/* Central Animated Security Shield */}
      <div className="relative z-20 flex items-center justify-center">
        {!reducedMotion && (
          <div className="animate-pulse-ring absolute h-44 w-44 rounded-full border-2 border-[#2563EB]/25" />
        )}
        <div
          className={`absolute h-48 w-48 rounded-full border border-dashed border-[#7C3AED]/30 ${
            reducedMotion ? '' : 'animate-radar-sweep'
          }`}
        />

        <motion.div
          animate={floatAnim(0, 6)}
          className="relative flex h-36 w-36 items-center justify-center rounded-3xl border border-white bg-white/95 shadow-2xl shadow-[#2563EB]/18 ring-1 ring-[#E2E8F0]"
        >
          <svg
            viewBox="0 0 96 96"
            className="h-24 w-24"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="heroShieldFill"
                x1="12"
                y1="8"
                x2="84"
                y2="88"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="55%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <path
              d="M48 8L16 21V44.5C16 65.2 29.8 83.2 48 89C66.2 83.2 80 65.2 80 44.5V21L48 8Z"
              fill="url(#heroShieldFill)"
              fillOpacity="0.1"
              stroke="url(#heroShieldFill)"
              strokeWidth="3.2"
            />
            <path
              d="M48 24V38M48 56V70M32 37L43 44M64 37L53 44M32 58L43 51M64 58L53 51"
              stroke="url(#heroShieldFill)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="48" cy="47.5" r="7.5" fill="url(#heroShieldFill)" />
            <circle cx="48" cy="47.5" r="3" fill="#FFFFFF" />
          </svg>
        </motion.div>
      </div>

      {/* Floating Content Modality Icons */}
      <motion.div
        animate={floatAnim(0.2, 7)}
        className="glass-card-elevated absolute top-10 left-3 z-30 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:left-6"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
          <ImageIcon className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#0F172A]">Image Scan</p>
          <p className="text-[10px] text-[#64748B]">Visual Policy Check</p>
        </div>
      </motion.div>

      <motion.div
        animate={floatAnim(1.1, 8)}
        className="glass-card-elevated absolute top-8 right-3 z-30 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:right-6"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#7C3AED]">
          <Video className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#0F172A]">Video Guard</p>
          <p className="text-[10px] text-[#64748B]">Frame & Timeline</p>
        </div>
      </motion.div>

      <motion.div
        animate={floatAnim(1.9, 7)}
        className="glass-card-elevated absolute bottom-14 left-3 z-30 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:left-5"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#06B6D4]/12 text-[#0891B2]">
          <Mic className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#0F172A]">Audio Shield</p>
          <p className="text-[10px] text-[#64748B]">Speech Inspection</p>
        </div>
      </motion.div>

      <motion.div
        animate={floatAnim(0.7, 9)}
        className="glass-card-elevated absolute right-3 bottom-14 z-30 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:right-5"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A]/10 text-[#16A34A]">
          <FileText className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#0F172A]">Text Filter</p>
          <p className="text-[10px] text-[#64748B]">EN · HI · Hinglish</p>
        </div>
      </motion.div>

      {/* Small Illustrative Moderation Result Preview Pills */}
      <motion.div
        animate={floatAnim(1.4, 5)}
        className="glass-surface absolute -top-1 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-1.5 shadow-sm"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
        <span className="text-[11px] font-semibold text-[#0F172A] whitespace-nowrap">
          Illustrative Preview • Policy Engine UI
        </span>
      </motion.div>

      <motion.div
        animate={floatAnim(2.2, 6)}
        className="glass-card-elevated absolute -bottom-1 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full px-4 py-2"
      >
        <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
        <span className="text-xs font-semibold text-[#0F172A] whitespace-nowrap">
          Configurable Decisions: Approve · Review · Block
        </span>
      </motion.div>
    </div>
  );
}
