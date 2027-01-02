import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from './AnimatedButton';

gsap.registerPlugin(ScrollTrigger);

interface LowKeyHeroSceneProps {
  reducedMotion: boolean;
}

const SERVICE_ITEMS = [
  'Image Moderation',
  'Video + Repair',
  'Audio Moderation',
  'Text Moderation',
] as const;

// Geometric heavy architectural vector glyphs (72x100 cell, flat solid fills, identical across all devices)
const GLYPH_PATHS: Record<string, string> = {
  C: 'M14 0H72V18H22V82H72V100H14L0 86V14L14 0Z',
  O: 'M14 0H58L72 14V86L58 100H14L0 86V14L14 0ZM22 18V82H50V18H22Z',
  N: 'M0 0H22L50 56V0H72V100H50L22 44V100H0V0Z',
  T: 'M0 0H72V18H47V100H25V18H0V0Z',
  E: 'M0 0H72V18H22V41H64V59H22V82H72V100H0V0Z',
  G: 'M14 0H72V18H22V82H50V57H36V40H72V86L58 100H14L0 86V14L14 0Z',
  U: 'M0 0H22V82H50V0H72V86L58 100H14L0 86V0Z',
  A: 'M14 0H58L72 14V100H50V66H22V100H0V14L14 0ZM22 18V48H50V18H22Z',
  R: 'M0 0H58L72 14V44L58 58H48L72 100H49L26 58H22V100H0V0ZM22 18V42H50V18H22Z',
  D: 'M0 0H56L72 16V84L56 100H0V0ZM22 18V82H46L51 77V23L46 18H22Z',
};

function renderWordPaths(word: string, startX: number, y: number, step = 84) {
  return word.split('').map((ch, i) => {
    const d = GLYPH_PATHS[ch];
    if (!d) return null;
    return (
      <path
        key={`${word}-${i}`}
        d={d}
        transform={`translate(${startX + i * step}, ${y})`}
      />
    );
  });
}

export function LowKeyHeroScene({ reducedMotion }: LowKeyHeroSceneProps) {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const wallWrapRef = useRef<HTMLDivElement | null>(null);
  const titleWrapRef = useRef<HTMLDivElement | null>(null);
  const productStageRef = useRef<HTMLDivElement | null>(null);
  const productImgRef = useRef<HTMLDivElement | null>(null);
  const propsNear1Ref = useRef<HTMLDivElement | null>(null);
  const propsNear2Ref = useRef<HTMLDivElement | null>(null);
  const propsNear3Ref = useRef<HTMLDivElement | null>(null);
  const calmTextRef = useRef<HTMLDivElement | null>(null);
  const closeLineRef = useRef<HTMLDivElement | null>(null);
  const serviceStackRef = useRef<HTMLDivElement | null>(null);
  const [ctaConfirmed, setCtaConfirmed] = useState(false);

  // Subtle slow ~1s warm light-up once on page load (immediate if reduced motion)
  useEffect(() => {
    const veil = veilRef.current;
    if (!veil) return;
    if (reducedMotion) {
      veil.style.opacity = '0';
      return;
    }
    const tween = gsap.fromTo(
      veil,
      { opacity: 0.9 },
      { opacity: 0, duration: 1.05, ease: 'power2.out' }
    );
    return () => {
      tween.kill();
    };
  }, [reducedMotion]);

  // Subtle cursor parallax: near props move most, sculpture slightly, back wall almost nothing
  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;

      if (wallWrapRef.current) {
        wallWrapRef.current.style.transform = `translate3d(${-currentX * 2}px, ${-currentY * 1.2}px, 0)`;
      }
      if (productImgRef.current) {
        productImgRef.current.style.transform = `translate3d(${-currentX * 6}px, ${-currentY * 3.5}px, 0)`;
      }
      if (propsNear1Ref.current) {
        propsNear1Ref.current.style.transform = `translate3d(${-currentX * 18}px, ${-currentY * 10}px, 0)`;
      }
      if (propsNear2Ref.current) {
        propsNear2Ref.current.style.transform = `translate3d(${-currentX * 22}px, ${-currentY * 12}px, 0)`;
      }
      if (propsNear3Ref.current) {
        propsNear3Ref.current.style.transform = `translate3d(${-currentX * 25}px, ${-currentY * 13}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    section.addEventListener('pointermove', handleMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      section.removeEventListener('pointermove', handleMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Pinned Scroll Camera + Service Deliverables Exploded Reveal + Reverse Exit
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    const mm = gsap.matchMedia();

    mm.add('(min-height: 580px)', () => {
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>('.cg-exploded-card');
        const lines = gsap.utils.toArray<HTMLElement>('.cg-exploded-line');
        const isCompactWidth = window.innerWidth < 768;

        gsap.set(serviceStackRef.current, { autoAlpha: 0 });
        gsap.set(cards, { y: 120, scale: 0.92, autoAlpha: 0 });
        gsap.set(lines, { scaleX: 0, autoAlpha: 0, transformOrigin: 'left center' });
        gsap.set(closeLineRef.current, { autoAlpha: 0, y: 10 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 3.1)}`,
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // STAGE 1 (0 -> 34): Camera dollies smoothly toward optical-crystal aperture
        tl.to(
          wallWrapRef.current,
          { scale: isCompactWidth ? 1.1 : 1.12, ease: 'none', duration: 34 },
          0
        )
          .to(
            productStageRef.current,
            {
              scale: isCompactWidth ? 1.32 : 1.36,
              yPercent: isCompactWidth ? 3 : 2,
              ease: 'none',
              duration: 34,
            },
            0
          )
          .to(
            titleWrapRef.current,
            { autoAlpha: 0, y: -16, ease: 'power1.out', duration: 15 },
            2
          )
          .to(
            calmTextRef.current,
            { autoAlpha: 0, y: 10, ease: 'power1.out', duration: 15 },
            2
          )
          .to(
            propsNear1Ref.current,
            { xPercent: -95, yPercent: 25, autoAlpha: 0, ease: 'none', duration: 22 },
            0
          )
          .to(
            propsNear2Ref.current,
            { xPercent: 95, yPercent: 20, autoAlpha: 0, ease: 'none', duration: 22 },
            0
          )
          .to(
            propsNear3Ref.current,
            { xPercent: 110, yPercent: -30, autoAlpha: 0, ease: 'none', duration: 20 },
            0
          );

        // Close-up true page line appears in calm upper wall space
        tl.to(
          closeLineRef.current,
          { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 10 },
          24
        );

        // STAGE 2 (40 -> 52): Fade close-up line, pull camera smoothly down-back for vertical card stack
        tl.to(
          closeLineRef.current,
          { autoAlpha: 0, y: -8, ease: 'power1.in', duration: 6 },
          39
        )
          .to(
            wallWrapRef.current,
            { scale: 1.04, yPercent: 10, ease: 'power1.inOut', duration: 12 },
            41
          )
          .to(
            productStageRef.current,
            {
              scale: 1,
              yPercent: isCompactWidth ? 13 : 12,
              ease: 'power1.inOut',
              duration: 12,
            },
            41
          );

        // STAGE 2B (52 -> 70): Plain low-key deliverable cards rise cleanly above crown
        tl.set(serviceStackRef.current, { autoAlpha: 1 }, 51);

        cards.forEach((card, idx) => {
          const tStart = 52 + idx * 3.5;
          tl.to(
            card,
            { y: 0, scale: 1, autoAlpha: 1, ease: 'power2.out', duration: 6 },
            tStart
          );
          if (lines[idx]) {
            tl.to(
              lines[idx],
              { scaleX: 1, autoAlpha: 1, ease: 'power2.out', duration: 4 },
              tStart + 2.5
            );
          }
        });

        // Hold open deliverables cleanly (70 -> 82), then reverse return (lowest card first)
        const reversedIdx = [...cards.keys()].reverse();
        reversedIdx.forEach((origIdx, step) => {
          const tRet = 82 + step * 3.0;
          if (lines[origIdx]) {
            tl.to(
              lines[origIdx],
              { scaleX: 0, autoAlpha: 0, ease: 'power1.in', duration: 3 },
              tRet
            );
          }
          tl.to(
            cards[origIdx],
            { y: 120, scale: 0.92, autoAlpha: 0, ease: 'power2.in', duration: 5.5 },
            tRet + 0.6
          );
        });

        // Restore exact opening view seamlessly before unpinning
        tl.set(serviceStackRef.current, { autoAlpha: 0 }, 97)
          .to(
            wallWrapRef.current,
            { scale: 1, yPercent: 0, ease: 'power2.out', duration: 9 },
            91
          )
          .to(
            productStageRef.current,
            { yPercent: 0, ease: 'power2.out', duration: 9 },
            91
          )
          .to(
            [titleWrapRef.current, calmTextRef.current],
            { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 8 },
            92
          )
          .to(
            [propsNear1Ref.current, propsNear2Ref.current, propsNear3Ref.current],
            { xPercent: 0, yPercent: 0, autoAlpha: 1, ease: 'power2.out', duration: 8 },
            92
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  // True edge-to-edge 16:9 FULL-BLEED COVER sizing:
  // Covers 100% width and 100% height of EVERY screen (360x640, 390x844, 768x1024, 1440x900, 1920x1080).
  // In the 1344x756 studio plate: sculpture crown sits at 31.61% from top (68.39% from bottom) and base sits at 79.76%.
  const fullBleedCoverBoxClass =
    'pointer-events-none absolute left-1/2 -translate-x-1/2 top-[-12svh] h-[max(66vw,114svh)] w-[max(117vw,203svh)] sm:top-[-11svh] md:top-[-9svh] md:h-[max(65vw,114svh)] md:w-[max(116vw,203svh)] lg:top-[-5svh] lg:h-[max(62vw,110svh)] lg:w-[max(110vw,196svh)]';

  return (
    <>
      <section
        ref={sectionRef}
        aria-label="ContentGuard AI Studio Hero"
        className="relative flex h-[100svh] min-h-[580px] w-full flex-col justify-end overflow-hidden bg-[#171513] text-[#EDE3D5] select-none"
      >
        {/* LAYER 1: Full-Bleed Edge-to-Edge Studio Wall & Textured Slate Desk */}
        <div
          ref={wallWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 origin-[50%_50%] will-change-transform"
        >
          <div className={fullBleedCoverBoxClass}>
            <img
              src="/photos/empty-blurred.png"
              alt=""
              draggable={false}
              className="h-full w-full object-fill"
            />
          </div>

          {/* Soft calm low-key dark veil behind header links & bottom CTA row (>= 4.5:1 contrast) */}
          <div
            className="absolute inset-x-0 top-0 h-28"
            style={{
              background:
                'linear-gradient(to bottom, rgba(23,21,19,0.82) 0%, rgba(23,21,19,0.34) 65%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-44 sm:h-40"
            style={{
              background:
                'linear-gradient(to top, rgba(23,21,19,0.92) 0%, rgba(23,21,19,0.68) 48%, transparent 100%)',
            }}
          />
        </div>

        {/* LAYER 2 + LAYER 3 PIXEL-LOCKED FULL-BLEED CENTER STAGE */}
        <div
          ref={productStageRef}
          className="pointer-events-none absolute inset-0 origin-[50%_50%] will-change-transform"
        >
          <div className={fullBleedCoverBoxClass}>
            {/* LAYER 2A: 4 Plain Low-Key Deliverable Cards rising above the tower crown */}
            <div
              ref={serviceStackRef}
              className={`absolute left-1/2 z-20 flex w-[84vw] max-w-[320px] -translate-x-1/2 flex-col items-center gap-1.5 sm:gap-2 ${
                reducedMotion ? 'opacity-100' : ''
              }`}
              style={{ bottom: reducedMotion ? '68.8%' : '70.2%' }}
            >
              {SERVICE_ITEMS.map((item) => (
                <div
                  key={item}
                  className="cg-exploded-card flex w-full items-center justify-between gap-3 rounded-xl border border-[#EDE3D5]/22 bg-[#1E1B18]/92 px-4 py-1.5 text-[#EDE3D5] backdrop-blur-sm sm:py-2"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="cg-exploded-line inline-block h-[1px] w-5 bg-[#D2AA77]"
                      aria-hidden="true"
                    />
                    <span className="text-[14px] font-semibold tracking-tight text-[#EDE3D5] sm:text-[15px]">
                      {item}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#D2AA77]"
                  />
                </div>
              ))}
            </div>

            {/* LAYER 2B: Type in the Scene (bottom edge at 65.5% = overlaps top ~15%-18% behind sculpture crown at 68.39%) */}
            {!reducedMotion && (
              <div
                ref={titleWrapRef}
                aria-hidden="true"
                className="absolute left-1/2 z-10 flex w-full justify-center -translate-x-1/2"
                style={{ bottom: '65.4%' }}
              >
                {/* Wide desktop single-line heavy geometric vector SVG */}
                <svg
                  viewBox="0 0 1054 112"
                  className="hidden h-auto w-[86vw] max-w-[1140px] fill-[#CBB49B]/88 lg:block"
                  preserveAspectRatio="xMidYMid meet"
                >
                  {renderWordPaths('CONTENT', 6, 6, 82)}
                  {renderWordPaths('GUARD', 636, 6, 82)}
                </svg>

                {/* Mobile & tablet 2-line stacked vector SVG inside narrow portrait viewport */}
                <svg
                  viewBox="0 0 588 228"
                  className="block h-auto w-[68vw] max-w-[265px] fill-[#CBB49B]/88 sm:w-[72vw] sm:max-w-[330px] lg:hidden"
                  preserveAspectRatio="xMidYMid meet"
                >
                  {renderWordPaths('CONTENT', 6, 4, 84)}
                  {renderWordPaths('GUARD', 90, 122, 84)}
                </svg>
              </div>
            )}

            {/* Close-up true page line placed calmly in upper wall on zoom */}
            {!reducedMotion && (
              <div
                ref={closeLineRef}
                className="absolute left-1/2 z-20 flex w-[84vw] max-w-md -translate-x-1/2 justify-center px-4 text-center opacity-0"
                style={{ bottom: '70.5%' }}
              >
                <p className="text-base font-medium tracking-wide text-[#EDE3D5] sm:text-xl">
                  Separate AI checks for images, video, audio &amp; text.
                </p>
              </div>
            )}

            {/* LAYER 3: Razor-sharp Sculpture Cutout + Natural Studio Shadow (locked 1:1 with cover backdrop) */}
            <div ref={productImgRef} className="absolute inset-0 z-30 will-change-transform">
              <img
                src="/photos/product-cutout.png"
                alt="ContentGuard AI titanium optical lens and amber crystal verification sculpture"
                draggable={false}
                className="h-full w-full object-fill"
              />
            </div>
          </div>
        </div>

        {/* LAYER 4: Pre-blurred Depth-of-Field Foreground Props along outer margins */}
        <div
          ref={propsNear1Ref}
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 top-[22%] z-35 w-24 opacity-75 sm:-left-6 sm:top-[20%] sm:w-40 lg:-left-4 lg:top-[18%] lg:w-60 will-change-transform"
          style={{
            maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 55%, transparent 100%)',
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
          ref={propsNear2Ref}
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 bottom-[26%] z-35 w-28 opacity-75 sm:-right-6 sm:bottom-[22%] sm:w-48 lg:-right-4 lg:bottom-[18%] lg:w-68 will-change-transform"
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

        {/* Third foreground prop shown on wide screens only */}
        <div
          ref={propsNear3Ref}
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-[14%] z-35 hidden w-52 opacity-65 lg:block xl:-right-4 will-change-transform"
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

        {/* LAYER 5: Calm Bottom Row Over Full-Bleed Slate Desk Surface */}
        <div className="relative z-40 mx-auto w-full max-w-6xl px-4 pb-4 pt-2 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end sm:gap-6">
            <div ref={calmTextRef} className="max-w-xl space-y-1">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#EDE3D5] sm:text-3xl lg:text-4xl">
                Guard Every Frame.
              </h1>
              <p className="text-sm leading-snug text-[#D6C7B3] sm:text-base">
                Detect unsafe images, frames, audio &amp; text — and repair only
                harmful seconds automatically.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <AnimatedButton
                variant="lowkey"
                size="md"
                success={ctaConfirmed}
                successText="Opening Scanner..."
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  setCtaConfirmed(true);
                  window.setTimeout(() => navigate('/app/scanner'), 320);
                }}
              >
                Launch Scanner
              </AnimatedButton>
            </div>
          </div>
        </div>

        {/* Initial Low-Key Warm Light Fade-In Shroud (~1s once on mount; skipped when reduced-motion) */}
        <div
          ref={veilRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-45 bg-[#171513]"
          style={{ opacity: reducedMotion ? 0 : 0.9 }}
        />
      </section>

      {/* Reduced-Motion Calm Strip: scene -> line -> next section */}
      {reducedMotion && (
        <div className="bg-[#171513] py-8 text-center">
          <p className="mx-auto max-w-xl px-4 text-base font-medium tracking-wide text-[#EDE3D5] sm:text-xl">
            Separate AI checks for images, video, audio &amp; text.
          </p>
        </div>
      )}
    </>
  );
}
