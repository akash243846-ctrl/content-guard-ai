import {
  ArrowLeft,
  Clock,
  Download,
  Eye,
  FileText,
  Mic,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { EmptyState } from '../components/EmptyState';
import { GlassCard } from '../components/GlassCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { ReportCard } from '../components/ReportCard';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { fetchModerationRecordWithSignedUrl } from '../services/moderationService';
import type { ModerationRecord } from '../types';
import {
  downloadJsonFile,
  formatBytes,
  formatDateTime,
  formatDuration,
} from '../utils/formatters';

export function ModerationReportPage() {
  const { id } = useParams<{ id: string }>();
  const {
    records,
    liveRecords,
    loadingRecords,
    refreshRecords,
    showDemoData,
    addToast,
  } = useAppContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [liveRecord, setLiveRecord] = useState<ModerationRecord | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const loadedTargetIdRef = useRef<string | null>(null);

  const demoMatch = useMemo(() => {
    if (!showDemoData) return null;
    if (!id) return records[0] ?? null;
    return records.find((r) => r.id === id) ?? null;
  }, [id, records, showDemoData]);

  useEffect(() => {
    if (showDemoData) {
      loadedTargetIdRef.current = null;
      setLiveRecord(null);
      return;
    }

    const targetId = id ?? liveRecords[0]?.id;
    if (!targetId) {
      loadedTargetIdRef.current = null;
      setLiveRecord(null);
      return;
    }

    const localMatch = liveRecords.find((r) => r.id === targetId);
    if (!user?.id || localMatch?.id.startsWith('local-')) {
      loadedTargetIdRef.current = targetId;
      setLiveRecord(localMatch ?? null);
      return;
    }

    let cancelled = false;
    if (loadedTargetIdRef.current !== targetId) {
      setLoadingLive(true);
    }

    fetchModerationRecordWithSignedUrl(user.id, targetId).then((res) => {
      if (cancelled) return;
      loadedTargetIdRef.current = targetId;
      setLiveRecord(res.record ?? localMatch ?? null);
      setLoadingLive(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id, showDemoData, user?.id, liveRecords]);

  const record = showDemoData ? demoMatch : liveRecord;

  const handleDownload = () => {
    if (!record) return;
    downloadJsonFile(`contentguard-report-${record.id}.json`, record);
    addToast({
      title: 'Report Downloaded',
      description: `Exported ${record.id}.json (${record.isDemoData ? 'DEMO DATA' : 'Supabase Record'}).`,
      variant: 'success',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  if (loadingLive) {
    return (
      <DashboardLayout>
        <PageTransition className="space-y-6">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="chart" />
        </PageTransition>
      </DashboardLayout>
    );
  }

  if (!record) {
    return (
      <DashboardLayout>
        <PageTransition>
          <div className="mb-4">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/app/history')}
            >
              Back to History
            </AnimatedButton>
          </div>
          <EmptyState
            title="Moderation Report Unavailable"
            description={
              id
                ? `No report matching ID "${id}" was found for your account.`
                : 'Upload content in the Content Scanner to generate your first Supabase moderation record.'
            }
            actionLabel="Go to Content Scanner"
            onAction={() => navigate('/app/scanner')}
          />
        </PageTransition>
      </DashboardLayout>
    );
  }

  const decisionSummaryColor =
    record.decision === 'APPROVED'
      ? 'border-[#16A34A]/30 bg-[#16A34A]/8'
      : record.decision === 'BLOCKED'
        ? 'border-[#DC2626]/30 bg-[#DC2626]/8'
        : record.decision === 'NEEDS REVIEW'
          ? 'border-[#D97706]/30 bg-[#D97706]/8'
          : record.decision === 'PENDING'
            ? 'border-[#2563EB]/30 bg-[#2563EB]/8'
            : 'border-[#CBD5E1] bg-[#F1F5F9]';

  const confidencePercent =
    record.confidenceScore !== null
      ? Math.round(record.confidenceScore * 100)
      : null;

  const renderMediaPreview = (compactHeight = true) => {
    if (record.signedPreviewUrl) {
      if (record.contentType === 'image') {
        return (
          <img
            src={record.signedPreviewUrl}
            alt={record.contentName}
            className={`mx-auto rounded-xl border border-[#E2E8F0] object-contain ${
              compactHeight ? 'max-h-56' : 'max-h-[65vh]'
            }`}
          />
        );
      }
      if (record.contentType === 'video') {
        return (
          <video
            src={record.signedPreviewUrl}
            controls
            className={`w-full rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] ${
              compactHeight ? 'max-h-56' : 'max-h-[65vh]'
            }`}
          />
        );
      }
      if (record.contentType === 'audio') {
        return (
          <audio src={record.signedPreviewUrl} controls className="w-full" />
        );
      }
    }

    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          {record.contentType} {record.isDemoData ? 'Fixture Preview' : 'Content'}
        </p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[#475569]">
          {record.previewLabel ??
            record.textContent ??
            'Private media preview unavailable.'}
        </p>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/app/history')}
            >
              Back to History
            </AnimatedButton>
            {record.isDemoData && <StatusBadge status="DEMO DATA" size="md" />}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {record.decision === 'PENDING' && !record.isDemoData && (
              <AnimatedButton
                variant="outline"
                size="sm"
                leftIcon={
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingRecords ? 'animate-spin' : ''}`}
                  />
                }
                onClick={() => void refreshRecords()}
              >
                Check Status
              </AnimatedButton>
            )}
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<Eye className="h-4 w-4" />}
              onClick={() => setContentModalOpen(true)}
            >
              View Content
            </AnimatedButton>
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={handlePrint}
            >
              Print Report
            </AnimatedButton>
            <AnimatedButton
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownload}
            >
              Download Report
            </AnimatedButton>
          </div>
        </div>

        {/* Decision Header Card */}
        <GlassCard elevated className={`border ${decisionSummaryColor}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={record.decision} size="md" />
                <StatusBadge status={record.processingStatus} size="sm" />
                <span className="font-mono text-xs text-[#64748B]">
                  Report ID: {record.id}
                </span>
              </div>
              <h2 className="mt-3 text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                {record.contentName}
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                {record.decision === 'APPROVED' &&
                  'APPROVED: Content passed the configured moderation policy.'}
                {record.decision === 'BLOCKED' &&
                  'BLOCKED: A high-confidence policy violation was detected.'}
                {record.decision === 'NEEDS REVIEW' &&
                  'NEEDS REVIEW: Human verification is required.'}
                {record.decision === 'FAILED' &&
                  'FAILED: Processing failed and may need retry.'}
                {record.decision === 'PENDING' &&
                  'PENDING: Saved securely to Supabase. Awaiting AI moderation output from the Edge Function pipeline.'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 text-right shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Model Confidence
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-[#0F172A]">
                {confidencePercent !== null ? `${confidencePercent}%` : '—'}
              </p>
              {record.isDemoData && (
                <p className="text-[10px] font-semibold text-[#7C3AED]">
                  Illustrative Demo Value
                </p>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Report Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Metadata & Preview */}
          <div className="space-y-6 lg:col-span-5">
            <ReportCard
              title="Content Preview"
              subtitle={
                record.signedPreviewUrl
                  ? 'Private signed-URL preview (user-scoped)'
                  : `${record.contentType.toUpperCase()} asset overview`
              }
              icon={<Eye className="h-4.5 w-4.5" />}
            >
              {renderMediaPreview(true)}

              <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="text-[#64748B]">File Name</dt>
                  <dd className="mt-0.5 truncate font-semibold text-[#0F172A]">
                    {record.contentName}
                  </dd>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="text-[#64748B]">Content Type</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-[#0F172A]">
                    {record.contentType}
                  </dd>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="text-[#64748B]">File Size</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {formatBytes(record.fileSizeBytes)}
                  </dd>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="text-[#64748B]">Upload Date</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F172A]">
                    {formatDateTime(record.uploadDate)}
                  </dd>
                </div>
                {record.durationSec !== undefined &&
                  record.durationSec !== null && (
                    <div className="rounded-xl bg-[#F8FAFC] p-3">
                      <dt className="text-[#64748B]">Duration</dt>
                      <dd className="mt-0.5 font-semibold text-[#0F172A]">
                        {formatDuration(record.durationSec)}
                      </dd>
                    </div>
                  )}
                {record.language && (
                  <div className="rounded-xl bg-[#F8FAFC] p-3">
                    <dt className="text-[#64748B]">Language</dt>
                    <dd className="mt-0.5 font-semibold text-[#0F172A]">
                      {record.language}
                    </dd>
                  </div>
                )}
              </dl>
            </ReportCard>
          </div>

          {/* Right Column: Findings, Explanation, Detected Text & Timestamps */}
          <div className="space-y-6 lg:col-span-7">
            <ReportCard
              title="Detected Categories & Severity"
              subtitle="Policy classification results"
              icon={<ShieldAlert className="h-4.5 w-4.5" />}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-xs font-semibold text-[#64748B]">
                    Severity Level
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#0F172A]">
                    {record.severityLevel}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-xs font-semibold text-[#64748B]">
                    Processing Status
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge status={record.processingStatus} size="md" />
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-[#64748B]">
                  Detected Policy Categories
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {record.decision === 'PENDING' ? (
                    <span className="rounded-xl border border-[#2563EB]/25 bg-[#2563EB]/8 px-3 py-1.5 text-xs font-semibold text-[#2563EB]">
                      Pending AI moderation pipeline
                    </span>
                  ) : record.detectedCategories.length === 0 ? (
                    <span className="rounded-xl border border-[#16A34A]/25 bg-[#16A34A]/8 px-3 py-1.5 text-xs font-semibold text-[#16A34A]">
                      No policy violations detected
                    </span>
                  ) : (
                    record.detectedCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/8 px-3 py-1.5 text-xs font-semibold text-[#DC2626]"
                      >
                        {cat}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Explanation
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                  {record.explanation}
                </p>
              </div>
            </ReportCard>

            {(record.detectedText || record.textContent) && (
              <ReportCard
                title={
                  record.contentType === 'video' && record.detectedText
                    ? 'Extracted Audio Transcript'
                    : record.detectedText
                      ? 'Detected Text / Transcript'
                      : 'Submitted Text'
                }
                subtitle={
                  record.contentType === 'video' && record.detectedText
                    ? 'Spoken audio extracted from video for speech moderation'
                    : 'Text content associated with this record'
                }
                icon={
                  record.contentType === 'video' ||
                  record.contentType === 'audio' ? (
                    <Mic className="h-4.5 w-4.5" />
                  ) : (
                    <FileText className="h-4.5 w-4.5" />
                  )
                }
              >
                <pre className="whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#0F172A]">
                  {record.detectedText ?? record.textContent}
                </pre>
              </ReportCard>
            )}

            {(() => {
              const allFindings = record.timestamps ?? [];
              const frameFindings = allFindings.filter(
                (f) => f.source === 'video_frame'
              );
              const audioFindings = allFindings.filter(
                (f) => f.source === 'audio_track'
              );
              const hasSplitStreams =
                frameFindings.length > 0 || audioFindings.length > 0;

              if (hasSplitStreams) {
                return (
                  <div className="grid gap-6 sm:grid-cols-2">
                    <ReportCard
                      title="Video Frame Analysis"
                      subtitle="Visual frame moderation findings"
                      icon={<Video className="h-4.5 w-4.5" />}
                    >
                      {frameFindings.length === 0 ? (
                        <p className="text-xs text-[#64748B]">
                          No visual frame violations logged in{' '}
                          <code className="font-mono">moderation_findings</code>.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {frameFindings.map((ts, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                            >
                              <span className="font-mono text-xs font-bold text-[#2563EB]">
                                {formatDuration(ts.startSec)} –{' '}
                                {formatDuration(ts.endSec)}
                              </span>
                              <p className="mt-0.5 text-xs font-semibold text-[#0F172A]">
                                {ts.category} ({ts.severity})
                              </p>
                              <p className="text-xs text-[#64748B]">
                                {ts.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </ReportCard>

                    <ReportCard
                      title="Extracted Audio Analysis"
                      subtitle="Audio track speech & abuse findings"
                      icon={<Mic className="h-4.5 w-4.5" />}
                    >
                      {audioFindings.length === 0 ? (
                        <p className="text-xs text-[#64748B]">
                          No audio track violations logged in{' '}
                          <code className="font-mono">moderation_findings</code>.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {audioFindings.map((ts, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                            >
                              <span className="font-mono text-xs font-bold text-[#7C3AED]">
                                {formatDuration(ts.startSec)} –{' '}
                                {formatDuration(ts.endSec)}
                              </span>
                              <p className="mt-0.5 text-xs font-semibold text-[#0F172A]">
                                {ts.category} ({ts.severity})
                              </p>
                              <p className="text-xs text-[#64748B]">
                                {ts.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </ReportCard>
                  </div>
                );
              }

              if (allFindings.length > 0) {
                return (
                  <ReportCard
                    title="Video & Audio Moderation Timestamps"
                    subtitle="Flagged timeline intervals"
                    icon={<Clock className="h-4.5 w-4.5" />}
                  >
                    <div className="space-y-2.5">
                      {allFindings.map((ts, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                        >
                          <div>
                            <span className="font-mono text-xs font-bold text-[#2563EB]">
                              {formatDuration(ts.startSec)} –{' '}
                              {formatDuration(ts.endSec)}
                            </span>
                            <p className="mt-0.5 text-xs font-semibold text-[#0F172A]">
                              {ts.category} ({ts.severity})
                            </p>
                            <p className="text-xs text-[#64748B]">{ts.note}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ReportCard>
                );
              }

              return null;
            })()}
          </div>
        </div>

        {/* View Content Modal */}
        <Modal
          open={contentModalOpen}
          onClose={() => setContentModalOpen(false)}
          title={record.contentName}
          description={`Structured inspection modal • ${record.isDemoData ? 'DEMO DATA Fixture' : 'Private Supabase Asset'}`}
          size="lg"
          footer={
            <AnimatedButton
              variant="outline"
              size="sm"
              onClick={() => setContentModalOpen(false)}
            >
              Close
            </AnimatedButton>
          }
        >
          <div className="space-y-4 text-sm text-[#475569]">
            {renderMediaPreview(false)}
            {(record.detectedText || record.textContent) && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase text-[#64748B]">
                  Content Text
                </p>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 font-mono text-xs text-[#0F172A]">
                  {record.detectedText ?? record.textContent}
                </div>
              </div>
            )}
          </div>
        </Modal>
      </PageTransition>
    </DashboardLayout>
  );
}
