import {
  ArrowRight,
  BarChart3,
  Eye,
  History,
  ScanSearch,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnalyticsChart } from '../components/AnalyticsChart';
import { AnimatedButton } from '../components/AnimatedButton';
import { CrossModalInlineBadge } from '../components/CrossModalReportCard';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { StatusBadge } from '../components/StatusBadge';
import { StudioHeroScene } from '../components/StudioHeroScene';
import { VideoModalityInlineBadges } from '../components/VideoModalitySummary';
import { useAppContext } from '../hooks/useAppContext';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  computeDashboardStats,
  getActivitySeries,
  getContentTypeDistribution,
  getViolationCategories,
} from '../services/analyticsService';
import type { ModerationRecord } from '../types';
import { formatShortDate } from '../utils/formatters';

export function DashboardOverviewPage() {
  const { records, loadingRecords } = useAppContext();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotionSafe();

  const repairShowcaseRef = useRef<HTMLDivElement | null>(null);
  const repairPhotoRef = useRef<HTMLImageElement | null>(null);
  const repairWordRef = useRef<HTMLDivElement | null>(null);

  // Physics-damped cursor parallax for the 3-Stage Repair Optical Showcase
  useEffect(() => {
    const el = repairShowcaseRef.current;
    if (!el || reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (ev: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const tick = () => {
      cx += (tx - cx) * 0.055;
      cy += (ty - cy) * 0.055;

      if (repairPhotoRef.current) {
        repairPhotoRef.current.style.transform = `translate3d(${(-cx * 5).toFixed(2)}px, ${(-cy * 3).toFixed(2)}px, 0) scale(1.045)`;
      }
      if (repairWordRef.current) {
        repairWordRef.current.style.transform = `translate3d(${(-cx * 11).toFixed(2)}px, ${(-cy * 6).toFixed(2)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);
    return () => {
      el.removeEventListener('pointermove', onMove);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const stats = useMemo(() => computeDashboardStats(records), [records]);

  const modalityCounts = useMemo(() => {
    const counts = { image: 0, video: 0, audio: 0, text: 0 };
    for (const r of records) {
      if (r.contentType in counts) {
        counts[r.contentType as keyof typeof counts] += 1;
      }
    }
    return counts;
  }, [records]);

  const activityData = useMemo(
    () => getActivitySeries('7d', records),
    [records]
  );
  const distributionData = useMemo(
    () => getContentTypeDistribution(records),
    [records]
  );
  const categoryData = useMemo(
    () => getViolationCategories(records),
    [records]
  );

  const recentColumns: DataTableColumn<ModerationRecord>[] = [
    {
      key: 'contentName',
      header: 'Content Name',
      sortable: true,
      sortValue: (r) => r.contentName,
      render: (r) => (
        <span className="font-semibold text-[#EDE3D5]">{r.contentName}</span>
      ),
    },
    {
      key: 'contentType',
      header: 'Type',
      sortable: true,
      sortValue: (r) => r.contentType,
      render: (r) => (
        <span className="rounded-lg border border-[#EDE3D5]/12 bg-[#26221D] px-2.5 py-1 text-xs font-semibold capitalize text-[#D6C7B3]">
          {r.contentType}
        </span>
      ),
    },
    {
      key: 'uploadDate',
      header: 'Upload Date',
      sortable: true,
      sortValue: (r) => r.uploadDate,
      render: (r) => (
        <span className="text-xs text-[#C8B9A6]">
          {formatShortDate(r.uploadDate)}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.decision,
      render: (r) => (
        <div>
          <StatusBadge status={r.decision} />
          <VideoModalityInlineBadges record={r} />
          <CrossModalInlineBadge report={r.crossModalReport} />
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <button
          type="button"
          onClick={() => navigate(`/app/reports/${r.id}`)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#D2AA77] hover:underline"
        >
          <Eye className="h-3.5 w-3.5" />
          View Report
        </button>
      ),
    },
  ];

  const telemetryMetrics = [
    {
      label: 'Total Content Scanned',
      value: stats.totalScanned.toLocaleString(),
      detail: 'Your uploaded submissions',
      iconSrc: '/photos/icon-vault.png',
      to: '/app/history',
    },
    {
      label: 'Approved Content',
      value: stats.approvedCount.toLocaleString(),
      detail: `${stats.approvalRate}% approval share`,
      iconSrc: '/photos/icon-approved.png',
      to: '/app/analytics',
    },
    {
      label: 'Blocked Violations',
      value: stats.blockedCount.toLocaleString(),
      detail: `${stats.blockRate}% automated block share`,
      iconSrc: '/photos/icon-blocked.png',
      to: '/app/history',
    },
    {
      label: 'Pending / Repair Review',
      value: stats.needsReviewCount.toLocaleString(),
      detail: `${stats.reviewRate}% flagged or in repair`,
      iconSrc: '/photos/icon-repair.png',
      to: '/app/scanner',
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition>
        {/* CHAMBER 1: Full-Bleed Architectural Opening Scene */}
        <StudioHeroScene
          photoSrc="/photos/workspace-hero.png"
          sceneWord="STUDIO"
          eyebrow="Optical Verification Studio"
          title="Guard Every Frame."
          subtitle="Inspect images, video frames, spoken speech, and text in one seamless studio—with clean selective visual blur and audio mute fixes."
          actions={
            <>
              <AnimatedButton
                variant="lowkey"
                size="md"
                leftIcon={<ScanSearch className="h-4 w-4" />}
                onClick={() => navigate('/app/scanner')}
              >
                Open Content Scanner
              </AnimatedButton>
              <AnimatedButton
                variant="outline"
                size="md"
                leftIcon={<History className="h-4 w-4 text-[#D2AA77]" />}
                onClick={() => navigate('/app/history')}
              >
                Moderation History
              </AnimatedButton>
            </>
          }
          telemetryStrip={
            <div className="grid divide-y divide-[#EDE3D5]/10 overflow-hidden rounded-2xl border border-[#EDE3D5]/12 bg-[#161412]/72 backdrop-blur-xl sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {telemetryMetrics.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => navigate(m.to)}
                  className="group flex items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[#EDE3D5]/[0.04]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/10 bg-[#110F0D]/80 p-1">
                    <img
                      src={m.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wider text-[#A79986]">
                      {m.label}
                    </p>
                    <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-[#EDE3D5] tabular-nums">
                      {m.value}
                    </p>
                    <p className="truncate text-[11px] text-[#C8B9A6]">
                      {m.detail}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          }
        />

        {/* Lower Studio Chambers */}
        <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
          {/* CHAMBER 2: Sculptural Modality Runway */}
          <section aria-label="Inspection Modalities">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D2AA77]">
                01 · Inspection Modalities
              </h3>
              <span className="text-xs text-[#A79986]">
                Launch dedicated scanner bench per media stream
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  key: 'image',
                  title: 'Image Guard',
                  spec: 'PNG, JPG, WEBP, GIF',
                  count: modalityCounts.image,
                  imageSrc: '/photos/icon-image.png',
                  to: '/app/scanner?tab=image',
                },
                {
                  key: 'video',
                  title: 'Video & Auto-Repair',
                  spec: 'Frames, Speech & Safe MP4',
                  count: modalityCounts.video,
                  imageSrc: '/photos/icon-video.png',
                  to: '/app/scanner?tab=media&mode=video',
                },
                {
                  key: 'audio',
                  title: 'Audio Speech Guard',
                  spec: 'Hindi, English & Hinglish',
                  count: modalityCounts.audio,
                  imageSrc: '/photos/icon-audio.png',
                  to: '/app/scanner?tab=media&mode=audio',
                },
                {
                  key: 'text',
                  title: 'Text Moderation',
                  spec: 'Captions, Posts & Transcripts',
                  count: modalityCounts.text,
                  imageSrc: '/photos/icon-text.png',
                  to: '/app/scanner?tab=text',
                },
              ].map((portal) => (
                <GlassCard
                  key={portal.key}
                  hoverable
                  padding="sm"
                  className="group cursor-pointer p-4"
                  onClick={() => navigate(portal.to)}
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#EDE3D5]/12 bg-[#141210]/85 p-1.5">
                      <img
                        src={portal.imageSrc}
                        alt={portal.title}
                        className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#EDE3D5] transition-colors group-hover:text-[#D2AA77]">
                          {portal.title}
                        </p>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9C8E7D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#D2AA77]" />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#C8B9A6]">
                        {portal.spec}
                      </p>
                      <p className="mt-2 font-mono text-[11px] font-semibold text-[#D2AA77]">
                        {portal.count}{' '}
                        {portal.count === 1 ? 'record' : 'records'}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </section>

          {/* CHAMBER 3: 3-Stage Optical Repair Architecture Stage */}
          <section
            ref={repairShowcaseRef}
            aria-label="Automated Video Repair Architecture"
            className="relative overflow-hidden rounded-3xl border border-[#EDE3D5]/14 bg-[#171513] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.72)]"
          >
            <img
              ref={repairPhotoRef}
              src="/photos/repair-studio.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-[1.045] object-cover object-[76%_center] will-change-transform"
            />
            <div
              ref={repairWordRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 select-none justify-center lg:flex will-change-transform"
            >
              <span className="font-display text-[clamp(4rem,10vw,8.5rem)] leading-none font-black uppercase tracking-[0.16em] text-[#EDE3D5]/[0.045]">
                REPAIR
              </span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, rgba(23,21,19,0.95) 0%, rgba(23,21,19,0.82) 48%, rgba(23,21,19,0.20) 80%, rgba(23,21,19,0.36) 100%)',
              }}
            />

            <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D2AA77]">
                  02 · Precision Selective Repair Architecture
                </span>
                <h3 className="font-display text-2xl font-extrabold text-[#EDE3D5] sm:text-3xl">
                  Fix Only Flagged Seconds. Preserve Safe Scenes.
                </h3>
                <p className="max-w-xl text-sm leading-relaxed text-[#C8B9A6]">
                  Every submitted video isolates visual frames and extracted
                  speech independently—blurring unsafe segments, muting abusive
                  speech timestamps, and delivering a verified playable MP4.
                </p>

                <div className="grid gap-3 pt-2 sm:grid-cols-3">
                  {[
                    {
                      step: '01 · Visual BLUR',
                      desc: 'Timestamped optical filter over flagged frames',
                      iconSrc: '/photos/icon-blur-frame.png',
                    },
                    {
                      step: '02 · Audio MUTE',
                      desc: 'Surgical mute window over abusive speech',
                      iconSrc: '/photos/icon-mute-audio.png',
                    },
                    {
                      step: '03 · Verified MP4',
                      desc: 'Clean safe scenes preserved in downloadable MP4',
                      iconSrc: '/photos/icon-approved.png',
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-[#EDE3D5]/12 bg-[#161412]/78 p-3.5 backdrop-blur-md"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={item.iconSrc}
                          alt=""
                          aria-hidden="true"
                          className="h-8 w-8 object-contain"
                        />
                        <span className="text-xs font-bold text-[#EDE3D5]">
                          {item.step}
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-[#C8B9A6]">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* CHAMBER 4: Quick Actions & Moderation Status Overview */}
          <div className="grid gap-6 lg:grid-cols-12">
            <GlassCard className="lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#EDE3D5]">
                  Studio Shortcuts
                </h3>
                <span className="text-xs text-[#C8B9A6]">
                  Submit content &amp; inspect verdicts
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    title: 'Scan Image, Video, Audio or Text',
                    desc: 'Submit content for instant verification & repair',
                    icon: ScanSearch,
                    to: '/app/scanner',
                  },
                  {
                    title: 'Browse Moderation History',
                    desc: 'Inspect past Approved, Blocked & Repaired uploads',
                    icon: History,
                    to: '/app/history',
                  },
                  {
                    title: 'Explore Reports & Analytics',
                    desc: 'Inspect modality split and status breakdown charts',
                    icon: BarChart3,
                    to: '/app/analytics',
                  },
                  {
                    title: 'Account & Studio Settings',
                    desc: 'Manage your workspace profile and preferences',
                    icon: Settings,
                    to: '/app/settings',
                  },
                ].map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.to}
                      type="button"
                      onClick={() => navigate(qa.to)}
                      className="group flex items-start gap-3 rounded-xl border border-[#EDE3D5]/12 bg-[#161412]/80 p-3.5 text-left transition-all hover:border-[#D2AA77]/45 hover:bg-[#221E1A]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#272320] text-[#D2AA77]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#EDE3D5] group-hover:text-[#D2AA77]">
                          {qa.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#C8B9A6]">
                          {qa.desc}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#9C8E7D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#D2AA77]" />
                    </button>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-[#D2AA77]" />
                  <h3 className="text-base font-bold text-[#EDE3D5]">
                    Moderation Status Overview
                  </h3>
                </div>
              </div>

              {stats.totalScanned === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No moderation metrics yet"
                    description="Upload your first image, video, audio, or text file in the Content Scanner to see live statistics."
                  />
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {[
                    {
                      label: 'Approved Content',
                      pct: stats.approvalRate,
                      count: stats.approvedCount,
                      bar: 'bg-emerald-500',
                    },
                    {
                      label: 'In Review / Flagged',
                      pct: stats.reviewRate,
                      count: stats.needsReviewCount,
                      bar: 'bg-[#D2AA77]',
                    },
                    {
                      label: 'Blocked Violations',
                      pct: stats.blockRate,
                      count: stats.blockedCount,
                      bar: 'bg-red-500',
                    },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#EDE3D5]">
                          {row.label}
                        </span>
                        <span className="font-mono text-[#C8B9A6]">
                          {row.count.toLocaleString()} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#171513]">
                        <div
                          className={`h-full rounded-full ${row.bar} transition-all duration-500`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <AnalyticsChart
                title="Moderation Activity Over Time"
                subtitle="7-day breakdown of Approved, Blocked, and Flagged decisions"
                variant="area"
                data={activityData as unknown as Array<Record<string, unknown>>}
                xAxisKey="label"
                dataKeys={[
                  { key: 'approved', name: 'Approved', color: '#22C55E' },
                  {
                    key: 'needsReview',
                    name: 'Flagged / Review',
                    color: '#D2AA77',
                  },
                  { key: 'blocked', name: 'Blocked', color: '#EF4444' },
                ]}
              />
            </div>

            <div className="lg:col-span-4">
              <AnalyticsChart
                title="Content Type Distribution"
                subtitle="Volume split across media modalities"
                variant="donut"
                data={
                  distributionData as unknown as Array<Record<string, unknown>>
                }
              />
            </div>
          </div>

          {/* Safety Category Chart + Recent Reports */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <AnalyticsChart
                title="Detected Safety Categories"
                subtitle="Flagged counts across content safety dimensions"
                variant="bar"
                data={categoryData as unknown as Array<Record<string, unknown>>}
                xAxisKey="category"
                dataKeys={[
                  { key: 'count', name: 'Flagged Items', color: '#D2AA77' },
                ]}
              />
            </div>

            <GlassCard className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#EDE3D5]">
                  Recent Reports
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/app/history')}
                  className="text-xs font-semibold text-[#D2AA77] hover:underline"
                >
                  View All
                </button>
              </div>

              {records.length === 0 ? (
                <EmptyState
                  title="No recent reports"
                  description="Your verified media reports will appear here as soon as your scans finish."
                  actionLabel="Open Content Scanner"
                  onAction={() => navigate('/app/scanner')}
                />
              ) : (
                <div className="space-y-2.5">
                  {records.slice(0, 4).map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => navigate(`/app/reports/${rep.id}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EDE3D5]/12 bg-[#161412]/80 px-3.5 py-2.5 text-left transition-all hover:border-[#D2AA77]/45 hover:bg-[#231F1B]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#EDE3D5]">
                          {rep.contentName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#C8B9A6]">
                          {rep.contentType.toUpperCase()} &bull;{' '}
                          {rep.primaryCategory === 'None'
                            ? 'No violations'
                            : rep.primaryCategory}
                        </p>
                        <VideoModalityInlineBadges record={rep} />
                        <CrossModalInlineBadge report={rep.crossModalReport} />
                      </div>
                      <StatusBadge status={rep.decision} size="sm" />
                    </button>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Recent Moderation Activity Table */}
          <section aria-label="Recent Moderation Activity">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#EDE3D5]">
                Recent Moderation Activity
              </h3>
              <button
                type="button"
                onClick={() => navigate('/app/history')}
                className="text-xs font-semibold text-[#D2AA77] hover:underline"
              >
                Open Full History &rarr;
              </button>
            </div>

            <DataTable
              data={records.slice(0, 6)}
              columns={recentColumns}
              rowKey={(r) => r.id}
              loading={loadingRecords}
              pageSize={6}
              emptyTitle="No moderation activity available"
              emptyDescription="Upload content in the Content Scanner to view Approved, Blocked, or Repaired results."
              emptyActionLabel="Go to Content Scanner"
              onEmptyAction={() => navigate('/app/scanner')}
            />
          </section>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
