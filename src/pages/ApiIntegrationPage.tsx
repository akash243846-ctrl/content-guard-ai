import {
  Check,
  Code2,
  Copy,
  KeyRound,
  Plus,
  Terminal,
  WifiOff,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AnimatedButton } from '../components/AnimatedButton';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { GlassCard } from '../components/GlassCard';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  API_ENDPOINTS,
  getApiConnectionInfo,
  requestNewApiKey,
} from '../services/apiIntegrationService';
import { DEMO_API_LOGS } from '../services/demoFixtures';
import type { ApiRequestLog } from '../types';
import { formatDateTime } from '../utils/formatters';

export function ApiIntegrationPage() {
  const { showDemoData, setShowDemoData, addToast } = useAppContext();
  const { copiedKey, copy } = useCopyToClipboard();
  const connection = getApiConnectionInfo();

  const [selectedEndpointId, setSelectedEndpointId] = useState(
    API_ENDPOINTS[0].id
  );
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    'moderate:write',
    'reports:read',
  ]);
  const [keyFormError, setKeyFormError] = useState<string | null>(null);

  const activeEndpoint =
    API_ENDPOINTS.find((ep) => ep.id === selectedEndpointId) ??
    API_ENDPOINTS[0];

  const handleCopy = async (text: string, id: string) => {
    const ok = await copy(text, id);
    if (ok) {
      addToast({
        title: 'Copied to clipboard',
        variant: 'success',
        durationMs: 2000,
      });
    }
  };

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleCreateKeySubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = requestNewApiKey({
      name: newKeyName,
      scopes: selectedScopes,
    });
    setKeyFormError(res.message);
    addToast({
      title: 'Backend Not Connected',
      description: res.message,
      variant: 'warning',
    });
  };

  const logColumns: DataTableColumn<ApiRequestLog>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      sortValue: (l) => l.timestamp,
      render: (l) => (
        <span className="font-mono text-xs text-[#64748B]">
          {formatDateTime(l.timestamp)}
        </span>
      ),
    },
    {
      key: 'endpoint',
      header: 'Endpoint',
      render: (l) => (
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#2563EB]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#2563EB]">
            {l.method}
          </span>
          <code className="font-mono text-xs font-semibold text-[#0F172A]">
            {l.endpoint}
          </code>
          {l.isDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
        </div>
      ),
    },
    {
      key: 'contentType',
      header: 'Modality',
      render: (l) => (
        <span className="text-xs font-semibold capitalize text-[#475569]">
          {l.contentType}
        </span>
      ),
    },
    {
      key: 'statusCode',
      header: 'HTTP Status',
      render: (l) => (
        <span className="rounded-lg bg-[#16A34A]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#16A34A]">
          {l.statusCode}
        </span>
      ),
    },
    {
      key: 'latencyMs',
      header: 'Latency',
      render: (l) => (
        <span className="font-mono text-xs text-[#64748B]">
          {l.latencyMs} ms
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                API Integration
              </h2>
              <StatusBadge status={connection.statusLabel} size="md" />
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              Developer overview, endpoint schema reference, and key management
              prepared for external application integrations.
            </p>
          </div>
          <AnimatedButton
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setKeyFormError(null);
              setKeyModalOpen(true);
            }}
          >
            Provision API Key
          </AnimatedButton>
        </div>

        {/* Connection Status Banner */}
        <GlassCard className="border-l-4 border-l-[#D97706]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D97706]/10 text-[#D97706]">
                <WifiOff className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  API Connection Status: {connection.statusLabel}
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#64748B] sm:text-sm">
                  {connection.note}
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs text-[#0F172A]">
                  <span>Base URL: {connection.baseUrl}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(connection.baseUrl, 'base-url')}
                    className="text-[#2563EB] hover:underline"
                    aria-label="Copy Base URL"
                  >
                    {copiedKey === 'base-url' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Endpoint Documentation & Code Snippets */}
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-4" padding="sm">
            <div className="mb-3 flex items-center gap-2 px-2">
              <Code2 className="h-4 w-4 text-[#2563EB]" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                Endpoints Reference
              </h3>
            </div>
            <div className="space-y-1.5">
              {API_ENDPOINTS.map((ep) => {
                const active = ep.id === activeEndpoint.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => setSelectedEndpointId(ep.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-[#2563EB]/10 text-[#2563EB] ring-1 ring-[#2563EB]/20'
                        : 'text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold">
                        {ep.path}
                      </p>
                      <p className="truncate text-[11px] opacity-80">
                        {ep.title}
                      </p>
                    </div>
                    <span className="ml-2 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0F172A] shadow-2xs">
                      {ep.method}
                    </span>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <GlassCard className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  {activeEndpoint.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {activeEndpoint.description}
                </p>
              </div>
              <code className="rounded-lg bg-[#F1F5F9] px-3 py-1 font-mono text-xs font-bold text-[#0F172A]">
                {activeEndpoint.method} {activeEndpoint.path}
              </code>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <Terminal className="h-3.5 w-3.5" />
                  Example Request
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(activeEndpoint.requestExample, 'req-code')
                  }
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#2563EB] hover:bg-white"
                >
                  {copiedKey === 'req-code' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#0F172A]">
                <code>{activeEndpoint.requestExample}</code>
              </pre>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Example Response Contract
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(activeEndpoint.responseExample, 'res-code')
                  }
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#2563EB] hover:bg-white"
                >
                  {copiedKey === 'res-code' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#0F172A]">
                <code>{activeEndpoint.responseExample}</code>
              </pre>
            </div>
          </GlassCard>
        </div>

        {/* API Key Management & Integration Guide */}
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4.5 w-4.5 text-[#7C3AED]" />
                <h3 className="text-base font-bold text-[#0F172A]">
                  API Key Management
                </h3>
              </div>
              <StatusBadge status="NOT CONNECTED" size="sm" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              No live API keys are provisioned or exposed in frontend preview
              mode. Once your backend key-issuance service is connected, active
              scoped keys will appear here.
            </p>
            <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
              <p className="text-xs font-semibold text-[#0F172A]">
                0 Active API Keys
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Fake or placeholder secret tokens are intentionally omitted.
              </p>
              <AnimatedButton
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setKeyModalOpen(true)}
              >
                Request API Key Provisioning
              </AnimatedButton>
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-6">
            <h3 className="text-base font-bold text-[#0F172A]">
              Integration Quickstart Guide
            </h3>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569]">
              <li className="rounded-xl bg-[#F8FAFC] p-3">
                <strong className="text-[#0F172A]">
                  1. Configure Backend Endpoint:
                </strong>{' '}
                Set <code className="font-mono">VITE_MODERATION_API_URL</code>{' '}
                to your deployed moderation API gateway.
              </li>
              <li className="rounded-xl bg-[#F8FAFC] p-3">
                <strong className="text-[#0F172A]">
                  2. Authenticate Requests:
                </strong>{' '}
                Send server-side bearer tokens issued from your backend — never
                embed secret keys in public frontend bundles.
              </li>
              <li className="rounded-xl bg-[#F8FAFC] p-3">
                <strong className="text-[#0F172A]">
                  3. Handle Webhook / Polling States:
                </strong>{' '}
                Process <code className="font-mono">Uploaded</code>,{' '}
                <code className="font-mono">Queued</code>,{' '}
                <code className="font-mono">Processing</code>,{' '}
                <code className="font-mono">Completed</code>, and{' '}
                <code className="font-mono">Failed</code> callbacks.
              </li>
            </ol>
          </GlassCard>
        </div>

        {/* Request History Layout */}
        <section aria-label="API Request History">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#0F172A]">
                Recent API Request History
              </h3>
              {showDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
            </div>
          </div>

          <DataTable
            data={showDemoData ? DEMO_API_LOGS : []}
            columns={logColumns}
            rowKey={(l) => l.id}
            pageSize={5}
            emptyTitle="No live API requests recorded"
            emptyDescription="Connect your backend gateway to view live request logs, or enable DEMO DATA to inspect the layout."
            emptyActionLabel="Enable Demo Data"
            onEmptyAction={() => setShowDemoData(true)}
          />
        </section>

        {/* Provision Key Modal */}
        <Modal
          open={keyModalOpen}
          onClose={() => setKeyModalOpen(false)}
          title="Provision New API Key"
          description="Prepare key metadata and permission scopes for backend issuance."
        >
          <form onSubmit={handleCreateKeySubmit} className="space-y-4">
            {keyFormError && (
              <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/8 p-3 text-xs font-medium text-[#92400E]">
                {keyFormError}
              </div>
            )}

            <div>
              <label
                htmlFor="api-key-name"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Key Label
              </label>
              <input
                id="api-key-name"
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="e.g. Production Web Backend"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                Permission Scopes
              </span>
              <div className="flex flex-wrap gap-2">
                {['moderate:write', 'reports:read', 'policies:read'].map(
                  (scope) => {
                    const active = selectedScopes.includes(scope);
                    return (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => toggleScope(scope)}
                        className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {scope}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => setKeyModalOpen(false)}
              >
                Close
              </AnimatedButton>
              <AnimatedButton type="submit" size="sm">
                Submit Provision Request
              </AnimatedButton>
            </div>
          </form>
        </Modal>
      </PageTransition>
    </DashboardLayout>
  );
}
