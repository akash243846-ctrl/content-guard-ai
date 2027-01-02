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
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { ContentRepairPlanCard } from '../components/ContentRepairPlanCard';
import { CrossModalReportCard } from '../components/CrossModalReportCard';
import { EmptyState } from '../components/EmptyState';
import { GlassCard } from '../components/GlassCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { ReportCard } from '../components/ReportCard';
import { StatusBadge } from '../components/StatusBadge';
import { StudioHeroScene } from '../components/StudioHeroScene';
import { VideoModalitySummary } from '../components/VideoModalitySummary';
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
    liveRecords,
    loadingRecords,
    repairPlanError,
    refreshRecords,
    addToast,
  } = useAppContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [liveRecord, setLiveRecord] = useState<ModerationRecord | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const loadedTargetIdRef = useRef<string | null>(null);

  useEffect(() => {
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
  }, [id, user?.id, liveRecords]);

  const record = liveRecord;

  const handleDownload = () => {
    if (!record) return;
    downloadJsonFile(`contentguard-report-${record.id}.json`, record);
    addToast({
      title: 'Report Downloaded',
      description: `Exported report ${record.id.slice(0, 8)}.json.`,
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
                : 'Upload content in the Content Scanner to view Approved, Blocked, or Repaired reports here.'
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
      ? 'border-emerald-500/30 bg-[#1B221D]'
      : record.decision === 'BLOCKED'
        ? 'border-red-500/30 bg-[#231919]'
        : record.decision === 'NEEDS REVIEW'
          ? 'border-[#D2AA77]/35 bg-[#221E19]'
          : record.decision === 'PENDING'
            ? 'border-[#D2AA77]/30 bg-[#1F1C18]'
            : 'border-[#EDE3D5]/14 bg-[#1E1B18]';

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
            className={`mx-auto rounded-xl border border-[#EDE3D5]/14 object-contain ${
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
            className={`w-full rounded-xl border border-[#EDE3D5]/14 bg-black ${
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
      <div className="rounded-xl border border-dashed border-[#EDE3D5]/18 bg-[#171513] p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#D2AA77]">
          {record.contentType} Content
        </p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[#C8B9A6]">
          {record.previewLabel ??
            record.textContent ??
            'Private media preview unavailable.'}
        </p>
      </div>
    );
  };

  const verdictIconSrc = record.repairPlan?.repairedStoragePath
    ? '/photos/icon-repair.png'
    : record.decision === 'APPROVED'
      ? '/photos/icon-approved.png'
      : record.decision === 'BLOCKED'
        ? '/photos/icon-blocked.png'
        : '/photos/icon-vault.png';

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/history-studio.jpg"
          sceneWord="REPORT"
          eyebrow="Verification Case Record"
          title={record.contentName}
          subtitle={
            record.decision === 'APPROVED'
              ? record.contentType === 'video'
                ? 'APPROVED: Both extracted video frames and audio track passed safety checks.'
                : 'APPROVED: Content passed automated safety verification.'
              : record.decision === 'BLOCKED'
                ? record.contentType === 'video'
                  ? 'BLOCKED: A safety violation was detected in the video frames or audio track.'
                  : 'BLOCKED: Unsafe content was detected during analysis.'
                : record.decision === 'NEEDS REVIEW'
                  ? 'NEEDS REVIEW: Content requires manual review.'
                  : record.decision === 'FAILED'
                    ? 'FAILED: Processing could not be completed. Please retry.'
                    : 'PENDING: Submission queued for automated inspection.'
          }
          iconSrc={verdictIconSrc}
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={record.decision} size="sm" />
            </div>
          }
          compact
          actions={
            <div className="no-print flex flex-wrap items-center gap-2.5">
              <AnimatedButton
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => navigate('/app/history')}
              >
                Back to History
              </AnimatedButton>
              {(record.decision === 'PENDING' ||
                (record.decision === 'BLOCKED' && !record.repairPlan)) && (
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
                    {record.decision === 'BLOCKED'
                      ? 'Check Repair Status'
                      : 'Check Status'}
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
                variant="lowkey"
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownload}
              >
                Download Report
              </AnimatedButton>
            </div>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

        {/* Decision Header Card */}
        <GlassCard elevated className={`border ${decisionSummaryColor}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={record.decision} size="md" />
                <StatusBadge status={record.processingStatus} size="sm" />
                <span className="font-mono text-xs text-[#C8B9A6]">
                  Report ID: {record.id}
                </span>
              </div>
              <h2 className="mt-3 text-xl font-extrabold text-[#EDE3D5] sm:text-2xl">
                {record.contentName}
              </h2>
              <p className="mt-1 text-sm text-[#C8B9A6]">
                {record.decision === 'APPROVED' &&
                  (record.contentType === 'video'
                    ? 'APPROVED: Both extracted video frames and audio track passed safety checks, so the entire video is approved.'
                    : 'APPROVED: Content passed automated safety verification.')}
                {record.decision === 'BLOCKED' &&
                  (record.contentType === 'video'
                    ? 'BLOCKED: A safety violation was detected in the video frames or audio track.'
                    : 'BLOCKED: Unsafe content was detected during analysis.')}
                {record.decision === 'NEEDS REVIEW' &&
                  'NEEDS REVIEW: Content requires manual review.'}
                {record.decision === 'FAILED' &&
                  'FAILED: Processing could not be completed. Please retry.'}
                {record.decision === 'PENDING' &&
                  'PENDING: Your submission is queued and awaiting automated analysis.'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#EDE3D5]/14 bg-[#171513] px-4 py-3 text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8B9A6]">
                Confidence Score
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-[#EDE3D5]">
                {confidencePercent !== null ? `${confidencePercent}%` : '—'}
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Prominent Full-Width AI Repair Plan right below Decision Banner */}
        {record.repairPlan && (
          <ContentRepairPlanCard plan={record.repairPlan} />
        )}

        {record.decision === 'BLOCKED' &&
          !record.repairPlan &&
          repairPlanError && (
            <div className="rounded-2xl border border-[#D2AA77]/35 bg-[#D2AA77]/12 p-4 text-xs text-[#E6C79C]">
              <p className="font-bold">Repair details currently unavailable</p>
              <p className="mt-1">{repairPlanError}</p>
            </div>
          )}

        {/* Report Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Metadata & Preview */}
          <div className="space-y-6 lg:col-span-5">
            <ReportCard
              title="Content Preview"
              subtitle={
                record.signedPreviewUrl
                  ? 'Private workspace asset preview'
                  : `${record.contentType.toUpperCase()} asset overview`
              }
              icon={<Eye className="h-4.5 w-4.5" />}
            >
              {renderMediaPreview(true)}

              <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                  <dt className="text-[#A79986]">File Name</dt>
                  <dd className="mt-0.5 truncate font-semibold text-[#EDE3D5]">
                    {record.contentName}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                  <dt className="text-[#A79986]">Content Type</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-[#EDE3D5]">
                    {record.contentType}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                  <dt className="text-[#A79986]">File Size</dt>
                  <dd className="mt-0.5 font-semibold text-[#EDE3D5]">
                    {formatBytes(record.fileSizeBytes)}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                  <dt className="text-[#A79986]">Upload Date</dt>
                  <dd className="mt-0.5 font-semibold text-[#EDE3D5]">
                    {formatDateTime(record.uploadDate)}
                  </dd>
                </div>
                {record.durationSec !== undefined &&
                  record.durationSec !== null && (
                    <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                      <dt className="text-[#A79986]">Duration</dt>
                      <dd className="mt-0.5 font-semibold text-[#EDE3D5]">
                        {formatDuration(record.durationSec)}
                      </dd>
                    </div>
                  )}
                {record.language && (
                  <div className="rounded-xl border border-[#EDE3D5]/10 bg-[#171513] p-3">
                    <dt className="text-[#A79986]">Language</dt>
                    <dd className="mt-0.5 font-semibold text-[#EDE3D5]">
                      {record.language}
                    </dd>
                  </div>
                )}
              </dl>
            </ReportCard>
          </div>

          {/* Right Column: Dual-Stream Video Summary, Findings, Explanation, Detected Text & Timestamps */}
          <div className="space-y-6 lg:col-span-7">
            {record.contentType === 'video' && (
              <VideoModalitySummary record={record} />
            )}

            {record.crossModalReport && (
              <CrossModalReportCard report={record.crossModalReport} />
            )}

            <ReportCard
              title="Detected Categories & Severity"
              subtitle="Safety classification results"
              icon={<ShieldAlert className="h-4.5 w-4.5" />}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-4">
                  <p className="text-xs font-semibold text-[#C8B9A6]">
                    Severity Level
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#EDE3D5]">
                    {record.severityLevel}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-4">
                  <p className="text-xs font-semibold text-[#C8B9A6]">
                    Processing Status
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge status={record.processingStatus} size="md" />
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-[#C8B9A6]">
                  Detected Categories
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {record.decision === 'PENDING' ? (
                    <span className="rounded-xl border border-[#D2AA77]/30 bg-[#D2AA77]/12 px-3 py-1.5 text-xs font-semibold text-[#D2AA77]">
                      Analysis in progress
                    </span>
                  ) : record.detectedCategories.length === 0 ? (
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                      No violations detected
                    </span>
                  ) : (
                    record.detectedCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-xl border border-red-500/30 bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-300"
                      >
                        {cat}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D2AA77]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Explanation
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#EDE3D5]">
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
                    ? 'Spoken audio extracted from video for speech inspection'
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
                <pre className="whitespace-pre-wrap rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-4 font-mono text-xs leading-relaxed text-[#EDE3D5]">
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
                      subtitle="Visual frame findings"
                      icon={<Video className="h-4.5 w-4.5" />}
                    >
                      {frameFindings.length === 0 ? (
                        <p className="text-xs text-[#C8B9A6]">
                          No visual frame violations detected.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {frameFindings.map((ts, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3.5"
                            >
                              <span className="font-mono text-xs font-bold text-[#D2AA77]">
                                {formatDuration(ts.startSec)} –{' '}
                                {formatDuration(ts.endSec)}
                              </span>
                              <p className="mt-0.5 text-xs font-semibold text-[#EDE3D5]">
                                {ts.category} ({ts.severity})
                              </p>
                              <p className="text-xs text-[#C8B9A6]">
                                {ts.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </ReportCard>

                    <ReportCard
                      title="Extracted Audio Analysis"
                      subtitle="Audio track speech findings"
                      icon={<Mic className="h-4.5 w-4.5" />}
                    >
                      {audioFindings.length === 0 ? (
                        <p className="text-xs text-[#C8B9A6]">
                          No audio track violations detected.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {audioFindings.map((ts, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3.5"
                            >
                              <span className="font-mono text-xs font-bold text-[#D2AA77]">
                                {formatDuration(ts.startSec)} –{' '}
                                {formatDuration(ts.endSec)}
                              </span>
                              <p className="mt-0.5 text-xs font-semibold text-[#EDE3D5]">
                                {ts.category} ({ts.severity})
                              </p>
                              <p className="text-xs text-[#C8B9A6]">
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
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3.5"
                        >
                          <div>
                            <span className="font-mono text-xs font-bold text-[#D2AA77]">
                              {formatDuration(ts.startSec)} –{' '}
                              {formatDuration(ts.endSec)}
                            </span>
                            <p className="mt-0.5 text-xs font-semibold text-[#EDE3D5]">
                              {ts.category} ({ts.severity})
                            </p>
                            <p className="text-xs text-[#C8B9A6]">{ts.note}</p>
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
          description="Asset Inspection • Private Media Asset"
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
          <div className="space-y-4 text-sm text-[#C8B9A6]">
            {renderMediaPreview(false)}
            {(record.detectedText || record.textContent) && (
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase text-[#C8B9A6]">
                  Content Text
                </p>
                <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3 font-mono text-xs text-[#EDE3D5]">
                  {record.detectedText ?? record.textContent}
                </div>
              </div>
            )}
          </div>
        </Modal>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
