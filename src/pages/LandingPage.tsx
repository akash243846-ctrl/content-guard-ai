import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  ScanSearch,
  Server,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  UploadCloud,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  staggerContainerVariants,
  staggerItemVariants,
} from '../animations/variants';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { ShieldHeroIllustration } from '../components/ShieldHeroIllustration';
import { PublicLayout } from '../layouts/PublicLayout';

const FEATURE_CARDS = [
  {
    title: 'Image Moderation',
    description:
      'Inspect uploaded images for nudity, explicit visuals, graphic harm, and policy violations with drag-and-drop preview and clear validation.',
    icon: ImageIcon,
    accent: 'from-[#2563EB] to-[#06B6D4]',
    iconBg: 'bg-[#2563EB]/10 text-[#2563EB]',
    formats: 'PNG · JPG · WEBP · GIF',
  },
  {
    title: 'Video Moderation',
    description:
      'Extract audio tracks from uploaded videos to inspect visual frames and spoken audio separately with timestamp-ready reports.',
    icon: Video,
    accent: 'from-[#7C3AED] to-[#2563EB]',
    iconBg: 'bg-[#7C3AED]/10 text-[#7C3AED]',
    formats: 'MP4 · WEBM · MOV',
  },
  {
    title: 'Audio Moderation',
    description:
      'Analyze voice notes, podcasts, and user audio streams with built-in audio preview, transcription review fields, and policy alerts.',
    icon: Mic,
    accent: 'from-[#06B6D4] to-[#16A34A]',
    iconBg: 'bg-[#06B6D4]/12 text-[#0891B2]',
    formats: 'MP3 · WAV · OGG · M4A',
  },
  {
    title: 'Text Moderation',
    description:
      'Evaluate comments, posts, and chat logs across English, Hindi, Hinglish, and Auto Detect modes for hate speech, abuse, and threats.',
    icon: FileText,
    accent: 'from-[#2563EB] to-[#7C3AED]',
    iconBg: 'bg-[#16A34A]/10 text-[#16A34A]',
    formats: 'EN · HI · Hinglish · Auto',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 'Step 1',
    title: 'Upload Content',
    description:
      'Submit images, videos, audio clips, or multilingual text through the interactive Content Scanner or REST API integration endpoints.',
    icon: UploadCloud,
    color: 'text-[#2563EB] bg-[#2563EB]/10 border-[#2563EB]/20',
  },
  {
    step: 'Step 2',
    title: 'AI-Powered Analysis',
    description:
      'Content moves through queued and active inspection states against your enabled policy categories, severity ratings, and confidence thresholds.',
    icon: Cpu,
    color: 'text-[#7C3AED] bg-[#7C3AED]/10 border-[#7C3AED]/20',
  },
  {
    step: 'Step 3',
    title: 'Moderation Decision',
    description:
      'Receive structured Approve, Block, or Needs Review outcomes complete with category explanations, timestamps, and downloadable reports.',
    icon: ShieldCheck,
    color: 'text-[#06B6D4] bg-[#06B6D4]/12 border-[#06B6D4]/25',
  },
];

const SECURITY_CAPABILITIES = [
  {
    title: 'Secure File Processing',
    description:
      'Client-side MIME and size validation prior to upload staging, prepared for encrypted backend transport.',
    icon: ScanSearch,
  },
  {
    title: 'Private Storage',
    description:
      'Designed around isolated storage buckets and scoped object access so submitted media stays within your environment.',
    icon: Lock,
  },
  {
    title: 'Controlled Access',
    description:
      'Prepared for Supabase Auth sessions, scoped API keys, and role-aware workspace controls.',
    icon: Server,
  },
  {
    title: 'Configurable Moderation Policies',
    description:
      'Tune severity levels, confidence thresholds, and recommended actions independently for all seven policy categories.',
    icon: Sliders,
  },
];

const WHY_CHOOSE_ITEMS = [
  'Unified multi-modal workflow covering Image, Video, Audio, and Text in one console',
  'Multilingual text readiness supporting English, Hindi, Hinglish, and Auto Detect',
  'Transparent decision states: Approved, Blocked, Needs Review, and Failed with retry context',
  'Honest pipeline telemetry that separates visual UI previews from verified backend AI verdicts',
  'Clean modular TypeScript architecture prepared for Supabase Auth and REST API connection',
];

const FAQ_ITEMS = [
  {
    q: 'What types of content can ContentGuard AI moderate?',
    a: 'ContentGuard AI is structured to moderate four content modalities: images, videos, audio files, and text across English, Hindi, Hinglish, and Auto Detect modes.',
  },
  {
    q: 'Does ContentGuard AI support configurable moderation thresholds?',
    a: 'Yes. In the Moderation Policies page, administrators can toggle each of the seven categories (Nudity, Sexual Content, Hate Speech, Harassment, Abusive Language, Threats, Harmful Content), set severity levels, adjust confidence thresholds, and choose Approve, Block, or Needs Review actions.',
  },
  {
    q: 'Are the dashboard metrics and history items real scan results right now?',
    a: 'No. Until you connect your backend moderation API and Supabase Auth environment, illustrative records are explicitly badged DEMO DATA and can be toggled off to inspect live empty states.',
  },
  {
    q: 'How is backend authentication and API integration prepared?',
    a: 'Dedicated service modules in src/services handle auth readiness checks, upload validation, and REST API schema documentation. Live sign-in and live AI moderation activate once your environment variables and backend endpoints are connected.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout>
      <PageTransition>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-mesh-light pt-12 pb-20 sm:pt-16 sm:pb-24">
          <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/20 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
                <span>Intelligent Protection for Your Digital World</span>
              </div>

              <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:leading-[1.12]">
                Protect Your Digital World with{' '}
                <span className="bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#06B6D4] bg-clip-text text-transparent">
                  Intelligent AI Moderation.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                Detect harmful content, abusive language and policy violations
                across images, videos, audio and text with an intelligent
                moderation platform.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <AnimatedButton
                  size="lg"
                  rightIcon={<ArrowRight className="h-4.5 w-4.5" />}
                  onClick={() => navigate('/signup')}
                >
                  Get Started
                </AnimatedButton>
                <AnimatedButton
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    document
                      .getElementById('features')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Explore Features
                </AnimatedButton>
                <AnimatedButton
                  variant="ghost"
                  size="lg"
                  leftIcon={<Eye className="h-4 w-4 text-[#2563EB]" />}
                  onClick={() => navigate('/app')}
                >
                  Open Workspace
                </AnimatedButton>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  Images, Video, Audio &amp; Text
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />7 Safety
                  Policy Categories
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  Hindi · English · Hinglish
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <ShieldHeroIllustration />
            </motion.div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                <Layers className="h-3.5 w-3.5" />
                Multi-Modal Coverage
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
                Comprehensive Moderation Across Every Format
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base">
                One cohesive workspace to validate, preview, and route image,
                video, audio, and text submissions according to your safety
                policies.
              </p>
            </div>

            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <motion.div key={card.title} variants={staggerItemVariants}>
                    <GlassCard
                      hoverable
                      className="group relative flex h-full flex-col justify-between overflow-hidden"
                    >
                      <div
                        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${card.accent}`}
                      />
                      <div>
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${card.iconBg}`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <h3 className="mt-5 text-lg font-bold text-[#0F172A]">
                          {card.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                          {card.description}
                        </p>
                      </div>
                      <div className="mt-5 border-t border-[#F1F5F9] pt-3">
                        <span className="font-mono text-[11px] font-semibold text-[#475569]">
                          {card.formats}
                        </span>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="bg-[#F8FAFC] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F3FF] px-3 py-1 text-xs font-bold text-[#7C3AED]">
                Moderation Pipeline
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
                How ContentGuard AI Works
              </h2>
              <p className="mt-3 text-sm text-[#64748B] sm:text-base">
                A transparent three-stage moderation pipeline designed for
                predictable human and automated workflows.
              </p>
            </div>

            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-12 grid gap-6 md:grid-cols-3"
            >
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div key={item.step} variants={staggerItemVariants}>
                    <GlassCard hoverable elevated className="h-full">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-bold text-[#0F172A]">
                          {item.step}
                        </span>
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${item.color}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                      <h3 className="mt-5 text-xl font-bold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                        {item.description}
                      </p>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* SECURITY & WHY CHOOSE SECTION */}
        <section id="security" className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFEFF] px-3 py-1 text-xs font-bold text-[#0891B2]">
                  <Shield className="h-3.5 w-3.5" />
                  Intended Platform Capabilities
                </span>
                <h2 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
                  Security &amp; Governance by Design
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base">
                  ContentGuard AI is architected around clear operational
                  boundaries, controlled access patterns, and explicit policy
                  configuration rather than opaque black-box defaults.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {SECURITY_CAPABILITIES.map((cap) => {
                    const Icon = cap.icon;
                    return (
                      <GlassCard key={cap.title} hoverable padding="sm">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB]/10 to-[#7C3AED]/10 text-[#2563EB]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-sm font-bold text-[#0F172A]">
                          {cap.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                          {cap.description}
                        </p>
                      </GlassCard>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6">
                <GlassCard elevated className="bg-mesh-light">
                  <h3 className="text-xl font-extrabold text-[#0F172A]">
                    Why Choose ContentGuard AI
                  </h3>
                  <p className="mt-1.5 text-sm text-[#64748B]">
                    Built for product teams, community moderators, and API
                    integrators who value clarity, control, and light-speed
                    workflows.
                  </p>

                  <ul className="mt-6 space-y-3.5">
                    {WHY_CHOOSE_ITEMS.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white/90 p-3.5 text-sm text-[#0F172A]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#16A34A]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="bg-[#F8FAFC] py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="text-3xl font-extrabold text-[#0F172A]">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Clear answers about ContentGuard AI moderation capabilities and
                integration readiness.
              </p>
            </div>

            <div className="mt-10 space-y-3">
              {FAQ_ITEMS.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm font-bold text-[#0F172A] sm:text-base">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#2563EB]' : ''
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
                          <div className="border-t border-[#F1F5F9] px-5 py-4 text-sm leading-relaxed text-[#64748B]">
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

        {/* CTA SECTION */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-[#2563EB]/20 bg-gradient-to-br from-[#EFF6FF] via-white to-[#F5F3FF] p-8 text-center shadow-xl shadow-[#2563EB]/8 sm:p-12">
              <h2 className="text-2xl font-extrabold text-[#0F172A] sm:text-4xl">
                Ready to Protect Your Community?
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm text-[#475569] sm:text-base">
                Explore the interactive Content Scanner, configurable Moderation
                Policies, and Developer API reference in our live UI preview.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
                <AnimatedButton size="lg" onClick={() => navigate('/signup')}>
                  Get Started
                </AnimatedButton>
                <AnimatedButton
                  variant="outline"
                  size="lg"
                  onClick={() => navigate('/app/scanner')}
                >
                  Open Content Scanner
                </AnimatedButton>
              </div>
            </div>
          </div>
        </section>
      </PageTransition>
    </PublicLayout>
  );
}
