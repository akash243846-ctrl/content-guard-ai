import { Check, Code2, Copy, Shield, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { PublicLayout } from '../layouts/PublicLayout';
import {
  API_ENDPOINTS,
  getApiConnectionInfo,
} from '../services/apiIntegrationService';

export function DocumentationPage() {
  const connection = getApiConnectionInfo();
  const { copiedKey, copy } = useCopyToClipboard();
  const { addToast } = useAppContext();
  const navigate = useNavigate();

  const handleCopy = async (text: string, key: string) => {
    const ok = await copy(text, key);
    if (ok) {
      addToast({
        title: 'Copied to clipboard',
        variant: 'success',
        durationMs: 2200,
      });
    }
  };

  return (
    <PublicLayout>
      <PageTransition>
        <section className="bg-mesh-light py-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  <Code2 className="h-3.5 w-3.5" />
                  Developer Reference
                </div>
                <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
                  ContentGuard AI API Documentation
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-[#64748B] sm:text-base">
                  Integration contract and schema specifications for multimodal
                  content moderation endpoints.
                </p>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <StatusBadge status={connection.statusLabel} size="md" />
                <AnimatedButton
                  size="sm"
                  onClick={() => navigate('/app/api')}
                >
                  Open API Workspace Console
                </AnimatedButton>
              </div>
            </div>

            <GlassCard className="mt-8 border-l-4 border-l-[#D97706]">
              <div className="flex items-start gap-3">
                <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Backend Status: {connection.statusLabel}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                    {connection.note}
                  </p>
                </div>
              </div>
            </GlassCard>

            <div className="mt-8 space-y-6">
              {API_ENDPOINTS.map((ep) => (
                <GlassCard key={ep.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                          ep.method === 'POST'
                            ? 'bg-[#2563EB]/10 text-[#2563EB]'
                            : 'bg-[#16A34A]/10 text-[#16A34A]'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <code className="font-mono text-sm font-bold text-[#0F172A]">
                        {ep.path}
                      </code>
                    </div>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {ep.title}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm text-[#475569]">
                    {ep.description}
                  </p>

                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-3.5 py-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                          Example Request
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(ep.requestExample, `${ep.id}-req`)
                          }
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-white"
                        >
                          {copiedKey === `${ep.id}-req` ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#0F172A]">
                        <code>{ep.requestExample}</code>
                      </pre>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-3.5 py-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                          Example Response Schema
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(ep.responseExample, `${ep.id}-res`)
                          }
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-white"
                        >
                          {copiedKey === `${ep.id}-res` ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#0F172A]">
                        <code>{ep.responseExample}</code>
                      </pre>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            <GlassCard className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">
                    Ready to configure moderation policies?
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Explore policy thresholds and live preview layouts in the
                    workspace.
                  </p>
                </div>
              </div>
              <AnimatedButton onClick={() => navigate('/app/policies')}>
                Configure Policies
              </AnimatedButton>
            </GlassCard>
          </div>
        </section>
      </PageTransition>
    </PublicLayout>
  );
}
