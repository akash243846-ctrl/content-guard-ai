import {
  CheckCircle2,
  ScanSearch,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { WorkspaceAmbientStage } from '../components/WorkspaceAmbientStage';
import { PublicLayout } from '../layouts/PublicLayout';

const GUIDE_SECTIONS = [
  {
    imageSrc: '/photos/icon-image.png',
    title: 'Image Moderation',
    detail:
      'Upload PNG, JPG, WEBP, or GIF images to verify safety compliance and receive instant APPROVED or BLOCKED status with plain-language explanations.',
  },
  {
    imageSrc: '/photos/icon-video.png',
    title: 'Video Scan & Automated Repair',
    detail:
      'Uploaded videos inspect both visual frames and audible speech together. Safe videos pass immediately; partially unsafe videos receive clean visual blur and audio mute fixes with downloadable repaired MP4 output.',
  },
  {
    imageSrc: '/photos/icon-audio.png',
    title: 'Audio Moderation',
    detail:
      'Analyze spoken audio across Hindi, English, Hinglish, and other languages with detected transcript summaries and timestamps for flagged speech.',
  },
  {
    imageSrc: '/photos/icon-text.png',
    title: 'Text Moderation',
    detail:
      'Submit posts, captions, comments, or transcripts to check for abusive language, harassment, hate speech, or threats.',
  },
];

export function DocumentationPage() {
  const navigate = useNavigate();

  return (
    <PublicLayout tone="lowkey">
      <PageTransition>
        <section className="relative min-h-screen overflow-hidden bg-[#171513] pt-24 pb-16 text-[#EDE3D5]">
          <WorkspaceAmbientStage />
          <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#EDE3D5]/16 bg-[#1E1B18] px-3 py-1 text-xs font-semibold text-[#D2AA77]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Platform Guide
                </div>
                <h1 className="mt-3 text-3xl font-extrabold text-[#EDE3D5] sm:text-4xl">
                  How ContentGuard AI Works
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-[#C8B9A6] sm:text-base">
                  Upload your image, video, audio, or text in the workspace to
                  receive clear APPROVED, BLOCKED, or AI-Repaired verification
                  outcomes.
                </p>
              </div>
              <AnimatedButton
                variant="lowkey"
                size="sm"
                leftIcon={<ScanSearch className="h-4 w-4" />}
                onClick={() => navigate('/app/scanner')}
              >
                Open Content Scanner
              </AnimatedButton>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {GUIDE_SECTIONS.map((item) => (
                <GlassCard key={item.title} hoverable className="group">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#EDE3D5]/12 bg-[#141210]/85 p-1.5">
                    <img
                      src={item.imageSrc}
                      alt={item.title}
                      className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105"
                    />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#EDE3D5]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#C8B9A6]">
                    {item.detail}
                  </p>
                </GlassCard>
              ))}
            </div>

            <GlassCard className="mt-8">
              <div className="flex items-start gap-3">
                <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-[#D2AA77]" />
                <div>
                  <h2 className="text-base font-bold text-[#EDE3D5]">
                    Understanding Verdict States
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#C8B9A6]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>
                        <strong className="text-[#EDE3D5]">APPROVED:</strong>{' '}
                        All inspected visual and audio segments passed safety
                        verification.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-red-400" />
                      <span>
                        <strong className="text-[#EDE3D5]">BLOCKED:</strong>{' '}
                        Unsafe segments were detected and detailed in your
                        report.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D2AA77]" />
                      <span>
                        <strong className="text-[#EDE3D5]">REPAIRED:</strong>{' '}
                        Selective visual blur and audio mute fixes clean only
                        flagged timestamps while preserving safe scenes.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </GlassCard>
          </div>
        </section>
      </PageTransition>
    </PublicLayout>
  );
}
