import {
  CheckCircle2,
  HelpCircle,
  History,
  RefreshCw,
  ScanSearch,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { SearchBar } from '../components/SearchBar';
import { StatusBadge } from '../components/StatusBadge';
import { StudioHeroScene } from '../components/StudioHeroScene';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';

const SUPPORT_TOPICS = [
  {
    title: 'How do I scan an image, video, audio file, or text?',
    body: 'Open Content Scanner from the sidebar, choose the format tab, attach or paste your content, and run the scan. Your verdict and any repaired video appear automatically in Moderation History and Report view.',
  },
  {
    title: 'What do APPROVED, BLOCKED, and REPAIRED verdicts mean?',
    body: 'APPROVED means no unsafe frames, speech, or text were detected. BLOCKED means a safety violation was flagged. For eligible videos, automated AI Repair generates a cleaned MP4 blurring or muting only unsafe seconds.',
  },
  {
    title: 'Why are some blocked videos marked Not Repairable?',
    body: 'If nearly the entire video contains unsafe imagery or abusive language from start to finish, automatic repair is skipped and the full video stays blocked for safety compliance.',
  },
  {
    title: 'Which languages are supported for Audio & Text analysis?',
    body: 'Audio and Text checks support Automatic Detection, English, Hindi, and Hinglish across speech transcription and text inspection.',
  },
];

export function HelpSupportPage() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { schemaReady, refreshRecords } = useAppContext();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshRecords();
    setRefreshing(false);
  };

  const filteredTopics = SUPPORT_TOPICS.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.body.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/repair-studio.jpg"
          sceneWord="GUIDE"
          eyebrow="Studio Reference"
          title="Help & User Guide"
          subtitle="Quick guidance on scanning content, reading moderation verdicts, and previewing or downloading repaired videos."
          iconSrc="/photos/icon-repair.png"
          compact
          actions={
            <AnimatedButton
              variant="outline"
              size="sm"
              loading={refreshing}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={handleRefresh}
            >
              Refresh Workspace
            </AnimatedButton>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

        {/* Clean Workspace Status Overview */}
        <div className="grid gap-4 md:grid-cols-3">
          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#EDE3D5]">
                Account Access
              </span>
              <StatusBadge status={user ? 'CONNECTED' : 'PREVIEW MODE'} />
            </div>
            <p className="mt-2 text-xs text-[#C8B9A6]">
              {user
                ? `Signed in privately as ${user.email}.`
                : 'Sign in to access your private uploads and history.'}
            </p>
          </GlassCard>

          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#EDE3D5]">
                Analysis Pipeline
              </span>
              <StatusBadge
                status={schemaReady ? 'CONNECTED' : 'NOT CONNECTED'}
              />
            </div>
            <p className="mt-2 text-xs text-[#C8B9A6]">
              {schemaReady
                ? 'Visual, audio, and text safety checks are ready.'
                : 'Workspace connection initializing.'}
            </p>
          </GlassCard>

          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#EDE3D5]">
                Video Repair Output
              </span>
              <StatusBadge status="APPROVED" />
            </div>
            <p className="mt-2 text-xs text-[#C8B9A6]">
              Eligible blocked videos receive private MP4 preview and download links.
            </p>
          </GlassCard>
        </div>

        {/* Searchable Knowledge Base */}
        <GlassCard>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#D2AA77]" />
              <h3 className="text-base font-bold text-[#EDE3D5]">
                Frequently Asked Questions
              </h3>
            </div>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Filter help topics..."
              className="w-full sm:w-64"
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {filteredTopics.map((topic) => (
              <div
                key={topic.title}
                className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-4"
              >
                <h4 className="flex items-start gap-2 text-sm font-bold text-[#EDE3D5]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D2AA77]" />
                  <span>{topic.title}</span>
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#C8B9A6]">
                  {topic.body}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Quick Navigation */}
        <GlassCard className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#EDE3D5]">
              Ready to check media or inspect past results?
            </p>
            <p className="text-xs text-[#C8B9A6]">
              Jump directly to the Content Scanner or browse your Moderation History.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<History className="h-4 w-4" />}
              onClick={() => navigate('/app/history')}
            >
              Moderation History
            </AnimatedButton>
            <AnimatedButton
              size="sm"
              leftIcon={<ScanSearch className="h-4 w-4" />}
              onClick={() => navigate('/app/scanner')}
            >
              Content Scanner
            </AnimatedButton>
          </div>
        </GlassCard>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
