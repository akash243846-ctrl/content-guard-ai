import {
  BookOpen,
  Code2,
  Database,
  HelpCircle,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { SearchBar } from '../components/SearchBar';
import { StatusBadge } from '../components/StatusBadge';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  checkSupabaseConnection,
  type SupabaseHealthResult,
} from '../lib/supabaseClient';
import { getAuthConfigStatus } from '../services/authService';

const SUPPORT_TOPICS = [
  {
    title: 'How do I initialize Supabase tables & private Storage buckets?',
    body: 'Open Supabase Dashboard -> SQL Editor and run supabase/migrations/001_contentguard_schema.sql first, then run supabase/migrations/002_storage_buckets.sql.',
  },
  {
    title: 'How are private media uploads secured?',
    body: 'All media uploads go to private buckets (uploaded-images, original-media, processed-audio, extracted-frames) scoped by <auth.uid()>/<upload_id>/<filename> and accessed only via short-lived signed URLs.',
  },
  {
    title: 'How does ContentGuard AI call n8n without exposing webhook secrets?',
    body: 'The authenticated React client invokes the `start-moderation` Supabase Edge Function (`supabase/functions/start-moderation/index.ts`) with JWT verification enabled. The Edge Function verifies `content_uploads` ownership and calls `N8N_WEBHOOK_URL` server-side with `X-Webhook-Secret`.',
  },
  {
    title: 'Which languages are supported for Text Moderation?',
    body: 'Text Moderation supports Auto Detect, English, Hindi, and Hinglish selection alongside character limit validation.',
  },
];

export function HelpSupportPage() {
  const [query, setQuery] = useState('');
  const [health, setHealth] = useState<SupabaseHealthResult | null>(null);
  const [checking, setChecking] = useState(false);
  const navigate = useNavigate();
  const authStatus = getAuthConfigStatus();

  const runHealthCheck = async () => {
    setChecking(true);
    const res = await checkSupabaseConnection();
    setHealth(res);
    setChecking(false);
  };

  useEffect(() => {
    void runHealthCheck();
  }, []);

  const filteredTopics = SUPPORT_TOPICS.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.body.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
              Help, Setup &amp; Diagnostics
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Live Supabase Auth, PostgreSQL schema, private Storage bucket
              diagnostics, and Edge Function setup guide.
            </p>
          </div>
          <AnimatedButton
            variant="outline"
            size="sm"
            loading={checking}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={runHealthCheck}
          >
            Re-check Supabase Status
          </AnimatedButton>
        </div>

        {/* Live Environment Readiness Diagnostics */}
        <div className="grid gap-4 md:grid-cols-3">
          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                Supabase Auth
              </span>
              <StatusBadge
                status={
                  authStatus.configured && (health?.authHealthy ?? true)
                    ? 'CONNECTED'
                    : 'NOT CONNECTED'
                }
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B]">
              {authStatus.configured
                ? 'Configured with VITE_SUPABASE_URL & publishable key.'
                : `Missing: ${authStatus.missingEnvVars.join(', ')}`}
            </p>
          </GlassCard>

          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                PostgreSQL Tables
              </span>
              <StatusBadge
                status={health?.tablesReady ? 'CONNECTED' : 'NOT CONNECTED'}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B]">
              {health?.tablesReady
                ? 'profiles, content_uploads, moderation_results, findings, and rules detected.'
                : 'Run supabase/migrations/001_contentguard_schema.sql in Supabase SQL Editor.'}
            </p>
          </GlassCard>

          <GlassCard padding="sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                Private Storage Buckets
              </span>
              <StatusBadge
                status={health?.storageReady ? 'CONNECTED' : 'NOT CONNECTED'}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B]">
              {health?.storageReady
                ? 'All 4 private buckets (original-media, uploaded-images, processed-audio, extracted-frames) verified.'
                : 'Run supabase/migrations/002_storage_buckets.sql in Supabase SQL Editor.'}
            </p>
          </GlassCard>
        </div>

        {/* Manual Setup Steps Checklist */}
        <GlassCard>
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-bold text-[#0F172A]">
              Supabase Setup Checklist (SQL Editor &amp; Edge Functions)
            </h3>
          </div>
          <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#475569]">
            <li className="rounded-xl bg-[#F8FAFC] p-3">
              <strong className="text-[#0F172A]">1. Run SQL Schema:</strong>{' '}
              Open Supabase Dashboard &rarr; SQL Editor &rarr; paste and run{' '}
              <code className="font-mono">
                supabase/migrations/001_contentguard_schema.sql
              </code>
              .
            </li>
            <li className="rounded-xl bg-[#F8FAFC] p-3">
              <strong className="text-[#0F172A]">
                2. Create Private Storage Buckets &amp; RLS:
              </strong>{' '}
              Run{' '}
              <code className="font-mono">
                supabase/migrations/002_storage_buckets.sql
              </code>{' '}
              in SQL Editor.
            </li>
            <li className="rounded-xl bg-[#F8FAFC] p-3">
              <strong className="text-[#0F172A]">
                3. Deploy `start-moderation` Edge Function:
              </strong>{' '}
              Deploy{' '}
              <code className="font-mono">
                supabase/functions/start-moderation/index.ts
              </code>{' '}
              with JWT verification enabled using{' '}
              <code className="font-mono">
                npx supabase functions deploy start-moderation --project-ref fbznrxgovgznwhlxlfgj
              </code>
              .
            </li>
          </ol>
        </GlassCard>

        {/* Searchable Knowledge Base */}
        <GlassCard>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-bold text-[#0F172A]">
                Frequently Asked Questions
              </h3>
            </div>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Filter support topics..."
              className="w-full sm:w-64"
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {filteredTopics.map((topic) => (
              <div
                key={topic.title}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <h4 className="text-sm font-bold text-[#0F172A]">
                  {topic.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {topic.body}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Quick Navigation */}
        <GlassCard className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                Ready to test uploads or review API contracts?
              </p>
              <p className="text-xs text-[#64748B]">
                Jump directly to API Integration or the Content Scanner console.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<Code2 className="h-4 w-4" />}
              onClick={() => navigate('/app/api')}
            >
              API Integration
            </AnimatedButton>
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<ShieldCheck className="h-4 w-4" />}
              onClick={() => navigate('/app/policies')}
            >
              Policies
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
      </PageTransition>
    </DashboardLayout>
  );
}
