import gsap from 'gsap';
import { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';

interface AmbientRoomConfig {
  backdrop: string;
  watermark: string;
}

function getAmbientRoomConfig(pathname: string): AmbientRoomConfig {
  if (pathname.startsWith('/app/scanner')) {
    return { backdrop: '/photos/scanner-backdrop.jpg', watermark: 'SCAN' };
  }
  if (pathname.startsWith('/app/history') || pathname.startsWith('/app/reports')) {
    return { backdrop: '/photos/history-backdrop.jpg', watermark: 'ARCHIVE' };
  }
  if (pathname.startsWith('/app/analytics')) {
    return { backdrop: '/photos/analytics-backdrop.jpg', watermark: 'METRICS' };
  }
  if (
    pathname.startsWith('/app/settings') ||
    pathname.startsWith('/app/profile') ||
    pathname.startsWith('/app/help')
  ) {
    return { backdrop: '/photos/repair-backdrop.jpg', watermark: 'STUDIO' };
  }
  return { backdrop: '/photos/workspace-backdrop.png', watermark: 'GUARD' };
}

/**
 * Full-bleed damped cursor-reactive low-key studio atmosphere rendered behind Workspace & Guide views.
 * Combines route-specific pre-blurred optical plates, a middle-layer architectural watermark,
 * and pre-blurred near-lens foreground optics that glide smoothly with fine pointer input.
 */
export function WorkspaceAmbientStage() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotionSafe();
  const room = useMemo(() => getAmbientRoomConfig(pathname), [pathname]);

  const wallRef = useRef<HTMLDivElement | null>(null);
  const typeRef = useRef<HTMLDivElement | null>(null);
  const nearLeftRef = useRef<HTMLDivElement | null>(null);
  const nearTopRightRef = useRef<HTMLDivElement | null>(null);
  const nearBottomRightRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);

  // Subtle ~0.9s warm low-key light-up fade on mount
  useEffect(() => {
    const veil = veilRef.current;
    if (!veil) return;
    if (reducedMotion) {
      veil.style.opacity = '0';
      return;
    }
    const tween = gsap.fromTo(
      veil,
      { opacity: 0.72 },
      { opacity: 0, duration: 0.9, ease: 'power2.out' }
    );
    return () => {
      tween.kill();
    };
  }, [reducedMotion]);

  // Smooth physics-damped cursor + subtle scroll parallax (wall moves least, near optics move most)
  useEffect(() => {
    if (reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let scrollOffset = 0;

    const onMove = (e: PointerEvent) => {
      targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    const onScroll = () => {
      scrollOffset = Math.min(window.scrollY / 900, 1.4);
    };

    const tick = () => {
      curX += (targetX - curX) * 0.055;
      curY += (targetY - curY) * 0.055;

      if (wallRef.current) {
        wallRef.current.style.transform = `translate3d(${(-curX * 4).toFixed(2)}px, ${(-curY * 3 - scrollOffset * 8).toFixed(2)}px, 0) scale(1.04)`;
      }
      if (typeRef.current) {
        typeRef.current.style.transform = `translate3d(${(-curX * 9).toFixed(2)}px, ${(-curY * 5 - scrollOffset * 14).toFixed(2)}px, 0)`;
      }
      if (nearLeftRef.current) {
        nearLeftRef.current.style.transform = `translate3d(${(-curX * 22).toFixed(2)}px, ${(-curY * 14 - scrollOffset * 26).toFixed(2)}px, 0)`;
      }
      if (nearTopRightRef.current) {
        nearTopRightRef.current.style.transform = `translate3d(${(-curX * 26).toFixed(2)}px, ${(-curY * 16 - scrollOffset * 20).toFixed(2)}px, 0)`;
      }
      if (nearBottomRightRef.current) {
        nearBottomRightRef.current.style.transform = `translate3d(${(-curX * 30).toFixed(2)}px, ${(-curY * 18 - scrollOffset * 32).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    onScroll();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#171513] select-none"
    >
      {/* Layer 1: Pre-blurred full-bleed studio backdrop + single warm upper-left light beam */}
      <div
        ref={wallRef}
        className="absolute inset-0 origin-center will-change-transform"
        style={{ transform: 'scale(1.04)' }}
      >
        <img
          key={room.backdrop}
          src={room.backdrop}
          alt=""
          draggable={false}
          className="h-full w-full object-cover opacity-50 transition-opacity duration-700"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 12% 8%, rgba(210, 170, 119, 0.14) 0%, rgba(23, 21, 19, 0.74) 54%, rgba(19, 17, 15, 0.94) 100%)',
          }}
        />
      </div>

      {/* Layer 2: Calm architectural type watermark inside studio depth */}
      <div
        ref={typeRef}
        className="absolute inset-x-0 top-16 hidden justify-end pr-10 opacity-[0.045] lg:flex will-change-transform"
      >
        <span className="font-display text-[120px] leading-none font-black tracking-[0.08em] text-[#EDE3D5]">
          {room.watermark}
        </span>
      </div>

      {/* Layer 3: Pre-blurred near foreground studio props for organic parallax depth */}
      <div
        ref={nearLeftRef}
        className="absolute -bottom-6 -left-10 hidden w-44 opacity-50 md:block lg:w-64 will-change-transform"
        style={{
          maskImage: 'linear-gradient(to top, black 45%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to top, black 45%, transparent 100%)',
        }}
      >
        <img
          src="/photos/near-1.png"
          alt=""
          draggable={false}
          className="h-auto w-full object-contain"
        />
      </div>

      <div
        ref={nearTopRightRef}
        className="absolute -top-6 -right-10 w-32 opacity-35 sm:w-44 lg:w-56 will-change-transform"
        style={{
          maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 50%, transparent 100%)',
        }}
      >
        <img
          src="/photos/near-3.png"
          alt=""
          draggable={false}
          className="h-auto w-full object-contain"
        />
      </div>

      <div
        ref={nearBottomRightRef}
        className="absolute -right-8 bottom-4 hidden w-48 opacity-40 xl:block will-change-transform"
        style={{
          maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 55%, transparent 100%)',
        }}
      >
        <img
          src="/photos/near-2.png"
          alt=""
          draggable={false}
          className="h-auto w-full object-contain"
        />
      </div>

      {/* Initial subtle low-key light rise veil */}
      <div
        ref={veilRef}
        className="absolute inset-0 bg-[#171513]"
        style={{ opacity: reducedMotion ? 0 : 0.72 }}
      />
    </div>
  );
}
