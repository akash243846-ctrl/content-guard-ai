import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  Lock,
  ScanSearch,
  Server,
  Shield,
  Sliders,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { LowKeyHeroScene } from '../components/LowKeyHeroScene';
import { PageTransition } from '../components/PageTransition';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { PublicLayout } from '../layouts/PublicLayout';

const FEATURE_CARDS = [
  {
    title: 'Image Moderation',
    description:
      'Inspect uploaded images for nudity, explicit visuals, and policy violations with drag-and-drop preview.',
    iconSrc: '/photos/icon-image.png',
    formats: 'PNG · JPG · WEBP · GIF',
  },
  {
    title: 'Video + Repair',
    description:
      'Split video frames & audio at 1fps, pinpoint exact start seconds, and blur/mute unsafe segments cleanly.',
    iconSrc: '/photos/icon-video.png',
    formats: 'MP4 · WEBM · MOV',
  },
  {
    title: 'Audio Moderation',
    description:
      'Transcribe speech across Hindi, English, and Hinglish with exact start-to-end violation timestamps.',
    iconSrc: '/photos/icon-audio.png',
    formats: 'MP3 · WAV · OGG · M4A',
  },
  {
    title: 'Text Moderation',
    description:
      'Evaluate posts, comments, and chat logs for hate speech, harassment, abusive language, and threats.',
    iconSrc: '/photos/icon-text.png',
    formats: 'EN · HI · Hinglish · Auto',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Upload Media',
    description:
      'Submit images, videos, audio, or text through your ContentGuard moderation workspace.',
    iconSrc: '/photos/icon-vault.png',
  },
  {
    step: '02',
    title: 'AI Frame + Audio Scan',
    description:
      'Separate FFmpeg visual frames and WAV audio streams run in parallel against your rules.',
    iconSrc: '/photos/icon-repair.png',
  },
  {
    step: '03',
    title: 'Repair or Block',
    description:
      'Partial violations get selective BLUR & MUTE MP4 repair; full-video violations stay blocked cleanly.',
    iconSrc: '/photos/icon-approved.png',
  },
];

const SECURITY_CAPABILITIES = [
  {
    title: 'Verified File Bounds',
    description: 'MIME, size, and duration validation before FFmpeg processing.',
    icon: ScanSearch,
  },
  {
    title: 'Private Storage',
    description: 'Scoped user storage with short-lived encrypted access links only.',
    icon: Lock,
  },
  {
    title: 'Server-Side Secrets',
    description: 'Service keys and worker secrets stay isolated off the client.',
    icon: Server,
  },
  {
    title: 'Configurable Policies',
    description: 'Toggle categories, severity, and thresholds independently.',
    icon: Sliders,
  },
];

const WHY_CHOOSE_ITEMS = [
  'Unified multi-modal console for Image, Video, Audio, and Text',
  'Exact frame-by-frame and second-level audio violation tracking',
  'Automated FFmpeg BLUR & MUTE repair preserving safe footage',
  'Smart NOT REPAIRABLE guard for start-to-end unsafe videos',
];

const FAQ_ITEMS = [
  {
    q: 'Does ContentGuard AI blur safe parts of my video?',
    a: 'No. Only flagged visual timestamps and audio segments are repaired with FFmpeg boxblur and volume mute, keeping all safe scenes sharp and audible.',
  },
  {
    q: 'What happens if the entire video is unsafe from start to end?',
    a: 'When 80%+ of video frames violate safety rules, repair is automatically skipped, the video stays permanently BLOCKED, and the reason is displayed clearly.',
  },
  {
    q: 'Can I preview and download the repaired MP4?',
    a: 'Yes. Repaired videos are safely saved to your private account with an inline player and native MP4 download inside your dashboard.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotionSafe();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout tone="lowkey">
      <PageTransition>
        <div className="relative bg-[#171513] text-[#EDE3D5]">
          {/* FULL-BLEED LOW-KEY STUDIO HERO + SCROLL CAMERA + EXPLODED DELIVERABLES */}
          <LowKeyHeroScene reducedMotion={reducedMotion} />

          {/* MULTI-MODAL FEATURES (melts seamlessly out of #171513 slate desk without any divider line) */}
          <section id="features" className="bg-[#171513] py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-4xl space-y-4">
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#D2AA77]">
                  01 · Multimodal Coverage
                </span>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#EDE3D5] sm:text-5xl">
                  Comprehensive Moderation Across Every Format
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-[#D6C7B3] sm:text-lg">
                  Separate AI checks for visual frames and extracted speech so
                  safe scenes stay sharp.
                </p>
              </div>

              <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {FEATURE_CARDS.map((card) => (
                  <div
                    key={card.title}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-6 transition-colors duration-200 hover:border-[#D2AA77]/45"
                  >
                    <div>
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#141210] p-1.5">
                        <img
                          src={card.iconSrc}
                          alt={card.title}
                          className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <h3 className="mt-6 text-lg font-bold text-[#EDE3D5]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#D6C7B3]">
                        {card.description}
                      </p>
                    </div>
                    <div className="mt-6 border-t border-[#EDE3D5]/10 pt-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#D2AA77]">
                        {card.formats}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section id="how-it-works" className="bg-[#1B1815] py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl space-y-4">
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#D2AA77]">
                  02 · Pipeline Architecture
                </span>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#EDE3D5] sm:text-5xl">
                  From Upload to Verified Safe MP4
                </h2>
              </div>

              <div className="mt-12 grid gap-6 md:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-8"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="rounded-lg border border-[#EDE3D5]/14 bg-[#272320] px-3 py-1.5 text-sm font-bold text-[#EDE3D5]">
                          {item.step}
                        </span>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#141210] p-1">
                          <img
                            src={item.iconSrc}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      </div>
                      <h3 className="mt-6 text-xl font-bold text-[#EDE3D5]">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#D6C7B3]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECURITY & GOVERNANCE */}
          <section id="security" className="bg-[#171513] py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                <div className="space-y-6 lg:col-span-6">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#D2AA77]">
                    <Shield className="h-5 w-5" />
                    03 · Security &amp; Governance
                  </span>
                  <h2 className="font-display text-3xl font-extrabold text-[#EDE3D5] sm:text-4xl">
                    Private Storage &amp; Strict Access Control
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {SECURITY_CAPABILITIES.map((cap) => {
                      const Icon = cap.icon;
                      return (
                        <div
                          key={cap.title}
                          className="rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-5"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#272320] text-[#D2AA77]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <h3 className="mt-4 text-base font-bold text-[#EDE3D5]">
                            {cap.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#D6C7B3]">
                            {cap.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Why ContentGuard AI Low-Key Showcase Card */}
                <div className="lg:col-span-6">
                  <div className="rounded-3xl border border-[#EDE3D5]/15 bg-[#1E1B18] p-8 text-[#EDE3D5]">
                    <h3 className="text-lg font-bold text-[#EDE3D5]">
                      Why ContentGuard AI
                    </h3>
                    <p className="mt-2 text-sm text-[#D6C7B3]">
                      Built to catch nudity, abusive speech, and start-to-end
                      violations with zero silent failures.
                    </p>

                    <ul className="mt-6 space-y-3">
                      {WHY_CHOOSE_ITEMS.map((point, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 rounded-2xl border border-[#EDE3D5]/10 bg-[#272320] p-4 text-sm font-medium text-[#EDE3D5]"
                        >
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#D2AA77]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-8 flex flex-wrap gap-4">
                      <AnimatedButton
                        variant="lowkey"
                        size="md"
                        flashSuccessOnClick
                        successText="Ready!"
                        onClick={() => navigate('/app/scanner')}
                      >
                        Try Live Scanner
                      </AnimatedButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ SECTION */}
          <section id="faq" className="bg-[#1B1815] py-14 sm:py-20">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-[#D2AA77]">
                  04 · Answers
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-[#EDE3D5] sm:text-4xl">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="mt-8 space-y-4">
                {FAQ_ITEMS.map((item, index) => {
                  const isOpen = openFaq === index;
                  return (
                    <div
                      key={item.q}
                      className="overflow-hidden rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                        className="cg-interactive-btn flex w-full items-center justify-between gap-4 p-6 text-left"
                        aria-expanded={isOpen}
                      >
                        <span className="text-base font-bold text-[#EDE3D5] sm:text-lg">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#D2AA77] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-[#EDE3D5]/10 px-6 py-4 text-sm leading-relaxed text-[#D6C7B3] sm:text-base">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BOTTOM CTA SECTION */}
          <section className="bg-[#171513] py-14 sm:py-20">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-3xl border border-[#EDE3D5]/14 bg-[#1E1B18] p-8 text-center sm:p-12">
                <h2 className="font-display text-3xl font-extrabold text-[#EDE3D5] sm:text-5xl">
                  Ready to Moderate Smarter?
                </h2>
                <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#D6C7B3] sm:text-lg">
                  Open the scanner, inspect frame timestamps, and download clean
                  repaired MP4s.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                  <AnimatedButton
                    variant="lowkey"
                    size="lg"
                    onClick={() => navigate('/app/scanner')}
                  >
                    Open Content Scanner
                  </AnimatedButton>
                  <AnimatedButton
                    variant="lowkey-ghost"
                    size="lg"
                    onClick={() => navigate('/app')}
                  >
                    View Dashboard
                  </AnimatedButton>
                </div>
              </div>
            </div>
          </section>
        </div>
      </PageTransition>
    </PublicLayout>
  );
}
