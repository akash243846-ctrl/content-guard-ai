import gsap from 'gsap';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const AUTH_STUDIO_PILLARS = [
  {
    title: 'Image Guard',
    spec: 'PNG · JPG · WEBP · GIF',
    iconSrc: '/photos/icon-image.png',
  },
  {
    title: 'Video & Auto-Repair',
    spec: 'Frames · BLUR · Safe MP4',
    iconSrc: '/photos/icon-video.png',
  },
  {
    title: 'Audio Speech Guard',
    spec: 'Hindi · English · Hinglish',
    iconSrc: '/photos/icon-audio.png',
  },
  {
    title: 'Text Moderation',
    spec: 'Captions · Posts · Scripts',
    iconSrc: '/photos/icon-text.png',
  },
];

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const reducedMotion = useReducedMotionSafe();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const wordRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLDivElement | null>(null);
  const nearLeftRef = useRef<HTMLImageElement | null>(null);
  const nearRightRef = useRef<HTMLImageElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);

  // Subtle ~0.95s low-key studio warm light-up once on page load
  useEffect(() => {
    const veil = veilRef.current;
    if (!veil) return;
    if (reducedMotion) {
      veil.style.opacity = '0';
      return;
    }
    const tween = gsap.fromTo(
      veil,
      { opacity: 0.78 },
      { opacity: 0, duration: 0.95, ease: 'power2.out' }
    );
    return () => {
      tween.kill();
    };
  }, [reducedMotion]);

  // Physics-damped cursor parallax across wall, wordmark, sculptural gallery, and bokeh props
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const tick = () => {
      cx += (tx - cx) * 0.055;
      cy += (ty - cy) * 0.055;

      if (photoRef.current) {
        photoRef.current.style.transform = `translate3d(${(-cx * 4.5).toFixed(2)}px, ${(-cy * 3).toFixed(2)}px, 0) scale(1.045)`;
      }
      if (wordRef.current) {
        wordRef.current.style.transform = `translate3d(${(-cx * 10).toFixed(2)}px, ${(-cy * 5).toFixed(2)}px, 0)`;
      }
      if (showcaseRef.current) {
        showcaseRef.current.style.transform = `translate3d(${(-cx * 12).toFixed(2)}px, ${(-cy * 7).toFixed(2)}px, 0)`;
      }
      if (nearLeftRef.current) {
        nearLeftRef.current.style.transform = `translate3d(${(cx * 24).toFixed(2)}px, ${(cy * 15).toFixed(2)}px, 0)`;
      }
      if (nearRightRef.current) {
        nearRightRef.current.style.transform = `translate3d(${(cx * 28).toFixed(2)}px, ${(cy * 18).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);
    return () => {
      root.removeEventListener('pointermove', onMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleSpotMove = (e: MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen overflow-hidden bg-[#171513] text-[#EDE3D5]"
    >
      {/* Layer 1: Full-Bleed Low-Key Studio Photograph */}
      <img
        ref={photoRef}
        src="/photos/workspace-hero.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed inset-0 h-full w-full scale-[1.045] object-cover object-[72%_center] opacity-70 will-change-transform"
      />

      {/* Layer 2: Single Warm Upper-Left Contrast Veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 14% 10%, rgba(210, 170, 119, 0.16) 0%, rgba(23, 21, 19, 0.72) 52%, rgba(16, 14, 12, 0.94) 100%)',
        }}
      />

      {/* Layer 3: Architectural Mid-Depth Vector Wordmark */}
      <div
        ref={wordRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-14 hidden justify-start pl-12 opacity-[0.045] lg:flex will-change-transform select-none"
      >
        <span className="font-display text-[clamp(5rem,12vw,10rem)] leading-none font-black tracking-[0.12em] text-[#EDE3D5]">
          GUARD
        </span>
      </div>

      {/* Layer 4: Pre-Blurred Near Foreground Bokeh Optics */}
      <img
        ref={nearLeftRef}
        src="/photos/near-1.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed -bottom-10 -left-8 hidden h-56 w-56 object-contain opacity-45 md:block will-change-transform"
        style={{
          maskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 38%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 38%, transparent 72%)',
        }}
      />
      <img
        ref={nearRightRef}
        src="/photos/near-2.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed -top-8 -right-8 hidden h-52 w-52 object-contain opacity-40 lg:block will-change-transform"
        style={{
          maskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 38%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 38%, transparent 72%)',
        }}
      />

      {/* Initial subtle warm light-rise veil */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 bg-[#171513]"
        style={{ opacity: reducedMotion ? 0 : 0.78 }}
      />

      {/* Foreground Content Split */}
      <div className="relative z-10 mx-auto grid min-h-screen max-w-7xl px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Studio Exhibition Gallery */}
        <aside className="hidden flex-col justify-between py-10 pr-8 lg:col-span-6 lg:flex">
          <div>
            <BrandLogo to="/" showTagline size="md" />
          </div>

          <div ref={showcaseRef} className="my-auto space-y-6 py-8 will-change-transform">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#D2AA77]">
                Private Verification Atelier
              </span>
              <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#EDE3D5]">
                Every Stream Verified.
              </h2>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#D6C7B3]">
                Upload images, videos, speech audio, or text into your isolated
                moderation console—with timestamped findings and automatic safe
                MP4 repair.
              </p>
            </div>

            {/* 4 Sculptural Studio Hardware Pillars */}
            <div className="grid max-w-lg grid-cols-2 gap-3.5">
              {AUTH_STUDIO_PILLARS.map((item) => (
                <div
                  key={item.title}
                  onMouseMove={handleSpotMove}
                  className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-[#EDE3D5]/12 bg-[#181512]/72 p-3.5 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D2AA77]/45"
                >
                  {!reducedMotion && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      style={{
                        background:
                          'radial-gradient(220px circle at var(--mx, 20%) var(--my, 20%), rgba(210, 170, 119, 0.11), transparent 65%)',
                      }}
                    />
                  )}
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/10 bg-[#110F0D]/85 p-1">
                    <img
                      src={item.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="relative z-10 min-w-0">
                    <p className="truncate text-xs font-bold text-[#EDE3D5]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-[#C8B9A6]">
                      {item.spec}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quiet Smoked Studio Outcomes Bar */}
            <div className="flex max-w-lg items-center gap-5 rounded-2xl border border-[#EDE3D5]/12 bg-[#161412]/72 px-4 py-3 backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <img
                  src="/photos/icon-approved.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 object-contain"
                />
                <div>
                  <p className="text-[11px] font-bold text-[#EDE3D5]">
                    Instant Verdicts
                  </p>
                  <p className="text-[10px] text-[#C8B9A6]">
                    Approved or Blocked in real time
                  </p>
                </div>
              </div>
              <div className="h-7 w-px bg-[#EDE3D5]/12" />
              <div className="flex items-center gap-2.5">
                <img
                  src="/photos/icon-repair.png"
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 object-contain"
                />
                <div>
                  <p className="text-[11px] font-bold text-[#EDE3D5]">
                    Selective Auto-Repair
                  </p>
                  <p className="text-[10px] text-[#C8B9A6]">
                    Timestamped visual BLUR &amp; audio MUTE
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#A79986]">
            ContentGuard AI &bull; Intelligent Protection for Your Digital World.
          </p>
        </aside>

        {/* Right Smoked Glass Authentication Card */}
        <main className="flex flex-col justify-center py-10 lg:col-span-6 lg:pl-8">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8B9A6] transition-colors hover:text-[#D2AA77]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
              <div className="lg:hidden">
                <BrandLogo to="/" size="sm" />
              </div>
            </div>

            <motion.div
              onMouseMove={handleSpotMove}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="group glass-card-elevated relative overflow-hidden rounded-3xl p-6 sm:p-8"
            >
              {!reducedMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(420px circle at var(--mx, 20%) var(--my, 15%), rgba(210, 170, 119, 0.085), transparent 65%)',
                  }}
                />
              )}

              <div className="relative z-10 flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#EDE3D5]/14 bg-[#141210]/90 p-1.5">
                  <img
                    src="/photos/icon-profile.png"
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)]"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-extrabold text-[#EDE3D5]">
                    {title}
                  </h1>
                  <p className="mt-0.5 text-xs text-[#C8B9A6] sm:text-sm">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-6">{children}</div>
            </motion.div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#EDE3D5]/12 bg-[#161412]/78 px-4 py-3 text-xs text-[#C8B9A6] backdrop-blur-xl">
              <img
                src="/photos/icon-approved.png"
                alt=""
                aria-hidden="true"
                className="h-6 w-6 shrink-0 object-contain"
              />
              <span>
                Your moderation workspace, private uploads, and repaired videos
                remain strictly scoped to your signed-in account.
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
