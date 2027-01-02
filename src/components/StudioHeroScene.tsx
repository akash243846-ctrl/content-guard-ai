import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface StudioHeroSceneProps {
  photoSrc: string;
  sceneWord: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  iconSrc?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  telemetryStrip?: ReactNode;
  compact?: boolean;
  nearPropSrc?: string;
}

/**
 * Reusable Full-Bleed Architectural Studio Hero Chamber for Workspace routes.
 * Applies all 6 sequential photography principles: edge-to-edge low-key room photo,
 * single upper-left warm light beam fading seamlessly into #171513 slate floor,
 * geometric mid-depth scene typography, pre-blurred near optical props, and damped pointer parallax.
 */
export function StudioHeroScene({
  photoSrc,
  sceneWord,
  eyebrow,
  title,
  subtitle,
  iconSrc,
  badge,
  actions,
  telemetryStrip,
  compact = false,
  nearPropSrc = '/photos/near-1.png',
}: StudioHeroSceneProps) {
  const reducedMotion = useReducedMotionSafe();
  const rootRef = useRef<HTMLElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const wordRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLImageElement | null>(null);
  const nearRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let scrollFactor = 0;

    const onMove = (ev: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onScroll = () => {
      scrollFactor = Math.min(Math.max(window.scrollY / 500, 0), 1);
    };

    const tick = () => {
      curX += (targetX - curX) * 0.055;
      curY += (targetY - curY) * 0.055;

      const camZoom = 1.04 + scrollFactor * 0.04;
      if (photoRef.current) {
        photoRef.current.style.transform = `translate3d(${(-curX * 4).toFixed(2)}px, ${(-curY * 2.5 - scrollFactor * 6).toFixed(2)}px, 0) scale(${camZoom.toFixed(4)})`;
      }
      if (wordRef.current) {
        wordRef.current.style.transform = `translate3d(${(-curX * 10).toFixed(2)}px, ${(-curY * 5 - scrollFactor * 12).toFixed(2)}px, 0)`;
      }
      if (iconRef.current) {
        iconRef.current.style.transform = `translate3d(${(-curX * 14).toFixed(2)}px, ${(-curY * 9).toFixed(2)}px, 0)`;
      }
      if (nearRef.current) {
        nearRef.current.style.transform = `translate3d(${(curX * 22).toFixed(2)}px, ${(curY * 14).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    onScroll();
    el.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <section
      ref={rootRef}
      className="relative w-full overflow-hidden bg-[#171513]"
    >
      {/* Layer 1: Full-Bleed Low-Key Photographic Studio Plate */}
      <img
        ref={photoRef}
        src={photoSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.04] object-cover object-[74%_center] will-change-transform"
      />

      {/* Layer 2: Giant Architectural Scene Typography */}
      <div
        ref={wordRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[24%] hidden -translate-y-1/2 select-none justify-center overflow-hidden sm:flex will-change-transform"
      >
        <span className="font-display text-[clamp(4.5rem,12vw,10rem)] leading-none font-black uppercase tracking-[0.16em] text-[#EDE3D5]/[0.055]">
          {sceneWord}
        </span>
      </div>

      {/* Layer 3: Calm Left Readability Gradient + Smooth Bottom Basalt Melt */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(23,21,19,0.94) 0%, rgba(23,21,19,0.78) 42%, rgba(23,21,19,0.22) 74%, rgba(23,21,19,0.38) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        style={{
          background:
            'linear-gradient(to bottom, rgba(23,21,19,0) 0%, rgba(23,21,19,0.88) 70%, #171513 100%)',
        }}
      />

      {/* Layer 4: Pre-Blurred Foreground Bokeh Prop */}
      <img
        ref={nearRef}
        src={nearPropSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute -bottom-10 right-[2%] hidden h-40 w-40 object-contain opacity-30 lg:block will-change-transform"
        style={{
          maskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 35%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,0.88) 35%, transparent 72%)',
        }}
      />

      {/* Calm Studio Content & Optional Lower Hairline Telemetry Strip */}
      <div
        className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${
          compact ? 'pt-8 pb-7 sm:pt-10 sm:pb-9' : 'pt-10 pb-8 sm:pt-14 sm:pb-12'
        }`}
      >
        <div className="flex flex-col gap-6 lg:max-w-[62%]">
          <div className="flex items-start gap-4">
            {iconSrc && (
              <div className="hidden h-16 w-16 shrink-0 items-center justify-center sm:flex">
                <img
                  ref={iconRef}
                  src={iconSrc}
                  alt=""
                  aria-hidden="true"
                  className="h-16 w-16 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)] will-change-transform"
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D2AA77]">
                  {eyebrow}
                </span>
                {badge}
              </div>
              <h2
                className={`mt-2 font-display font-extrabold tracking-tight text-[#EDE3D5] ${
                  compact
                    ? 'text-2xl sm:text-4xl'
                    : 'text-3xl sm:text-5xl'
                }`}
              >
                {title}
              </h2>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#D6C7B3] sm:text-base">
                {subtitle}
              </p>
            </div>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          )}
        </div>

        {telemetryStrip && <div className="mt-8">{telemetryStrip}</div>}
      </div>
    </section>
  );
}
