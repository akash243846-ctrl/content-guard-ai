import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Code2,
  Database,
  Eye,
  FileSearch,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  staggerContainerVariants,
  staggerItemVariants,
} from '../animations/variants';
import { AnalyticsChart } from '../components/AnalyticsChart';
import { AnimatedButton } from '../components/AnimatedButton';
import { DataTable, type DataTableColumn } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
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
  const { records, liveRecords, loadingRecords, showDemoData, setShowDemoData } =
    useAppContext();
  const navigate = useNavigate();

  const stats = useMemo(
    () => computeDashboardStats(records, showDemoData),
    [records, showDemoData]
  );

  const activityData = useMemo(
    () => getActivitySeries(showDemoData, '7d', liveRecords),
    [showDemoData, liveRecords]
  );
  const distributionData = useMemo(
    () => getContentTypeDistribution(showDemoData, liveRecords),
    [showDemoData, liveRecords]
  );
  const categoryData = useMemo(
    () => getViolationCategories(showDemoData, liveRecords),
    [showDemoData, liveRecords]
  );

  const recentColumns: DataTableColumn<ModerationRecord>[] = [
    {
      key: 'contentName',
      header: 'Content Name',
      sortable: true,
      sortValue: (r) => r.contentName,
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#0F172A]">{r.contentName}</span>
          {r.isDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
        </div>
      ),
    },
    {
      key: 'contentType',
      header: 'Type',
      sortable: true,
      sortValue: (r) => r.contentType,
      render: (r) => (
        <span className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold capitalize text-[#475569]">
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
        <span className="text-xs text-[#64748B]">
          {formatShortDate(r.uploadDate)}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.decision,
      render: (r) => <StatusBadge status={r.decision} />,
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <button
          type="button"
          onClick={() => navigate(`/app/reports/${r.id}`)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <Eye className="h-3.5 w-3.5" />
          View Report
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        {/* Welcome Header & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                Moderation Command Center
              </h2>
              {showDemoData && <StatusBadge status="DEMO DATA" size="md" />}
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              {showDemoData
                ? 'Displaying illustrative DEMO DATA fixtures across charts, counters, and tables.'
                : 'Showing your live Supabase workspace uploads and moderation records.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<Database className="h-4 w-4 text-[#7C3AED]" />}
              onClick={() => setShowDemoData(!showDemoData)}
            >
              {showDemoData ? 'Preview Empty State' : 'Load Demo Data'}
            </AnimatedButton>
            <AnimatedButton
              size="sm"
              leftIcon={<ScanSearch className="h-4 w-4" />}
              onClick={() => navigate('/app/scanner')}
            >
              Open Content Scanner
            </AnimatedButton>
          </div>
        </div>

        {/* 4 Animated Stat Cards */}
        <motion.section
          aria-label="Key Moderation Statistics"
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <motion.div variants={staggerItemVariants}>
            <StatCard
              title="Total Content Scanned"
              value={stats.totalScanned}
              subtitle={
                showDemoData
                  ? 'Illustrative 7-day sample volume'
                  : 'No live scans recorded yet'
              }
              icon={<FileSearch className="h-5 w-5" />}
              accentGradient="from-[#2563EB] to-[#06B6D4]"
              iconBgClass="bg-[#2563EB]/10 text-[#2563EB]"
              isDemoData={showDemoData}
            />
          </motion.div>
          <motion.div variants={staggerItemVariants}>
            <StatCard
              title="Approved Content"
              value={stats.approvedCount}
              subtitle={`${stats.approvalRate}% approval share`}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accentGradient="from-[#16A34A] to-[#06B6D4]"
              iconBgClass="bg-[#16A34A]/10 text-[#16A34A]"
              isDemoData={showDemoData}
            />
          </motion.div>
          <motion.div variants={staggerItemVariants}>
            <StatCard
              title="Blocked Content"
              value={stats.blockedCount}
              subtitle={`${stats.blockRate}% automated block share`}
              icon={<XCircle className="h-5 w-5" />}
              accentGradient="from-[#DC2626] to-[#D97706]"
              iconBgClass="bg-[#DC2626]/10 text-[#DC2626]"
              isDemoData={showDemoData}
            />
          </motion.div>
          <motion.div variants={staggerItemVariants}>
            <StatCard
              title="Needs Review"
              value={stats.needsReviewCount}
              subtitle={`${stats.reviewRate}% queued for human verification`}
              icon={<AlertTriangle className="h-5 w-5" />}
              accentGradient="from-[#D97706] to-[#7C3AED]"
              iconBgClass="bg-[#D97706]/10 text-[#D97706]"
              isDemoData={showDemoData}
            />
          </motion.div>
        </motion.section>

        {/* Quick Actions & Status Overview */}
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0F172A]">
                Quick Actions
              </h3>
              <span className="text-xs text-[#64748B]">
                Direct workspace shortcuts
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: 'Scan Image, Video, Audio or Text',
                  desc: 'Launch multi-modal content validation',
                  icon: ScanSearch,
                  to: '/app/scanner',
                  color: 'text-[#2563EB] bg-[#2563EB]/10',
                },
                {
                  title: 'Configure Moderation Policies',
                  desc: 'Adjust thresholds across 7 safety rules',
                  icon: ShieldAlert,
                  to: '/app/policies',
                  color: 'text-[#7C3AED] bg-[#7C3AED]/10',
                },
                {
                  title: 'Explore Analytics & Trends',
                  desc: 'Inspect breakdown charts & export UI',
                  icon: BarChart3,
                  to: '/app/analytics',
                  color: 'text-[#0891B2] bg-[#06B6D4]/12',
                },
                {
                  title: 'API Integration Reference',
                  desc: 'Check connection status & endpoint docs',
                  icon: Code2,
                  to: '/app/api',
                  color: 'text-[#16A34A] bg-[#16A34A]/10',
                },
              ].map((qa) => {
                const Icon = qa.icon;
                return (
                  <button
                    key={qa.to}
                    type="button"
                    onClick={() => navigate(qa.to)}
                    className="group flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition-all hover:border-[#2563EB]/30 hover:bg-white hover:shadow-sm"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${qa.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#2563EB]">
                        {qa.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {qa.desc}
                      </p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-[#2563EB]" />
                <h3 className="text-base font-bold text-[#0F172A]">
                  Moderation Status Overview
                </h3>
              </div>
              {showDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
            </div>

            {stats.totalScanned === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No moderation metrics yet"
                  description="Enable Demo Data or connect your moderation API to track decision ratios."
                />
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {[
                  {
                    label: 'Approved Content',
                    pct: stats.approvalRate,
                    count: stats.approvedCount,
                    bar: 'bg-[#16A34A]',
                  },
                  {
                    label: 'Needs Human Review',
                    pct: stats.reviewRate,
                    count: stats.needsReviewCount,
                    bar: 'bg-[#D97706]',
                  },
                  {
                    label: 'Blocked Violations',
                    pct: stats.blockRate,
                    count: stats.blockedCount,
                    bar: 'bg-[#DC2626]',
                  },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A]">
                        {row.label}
                      </span>
                      <span className="font-mono text-[#64748B]">
                        {row.count.toLocaleString()} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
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
              subtitle="7-day breakdown of Approved, Blocked, and Needs Review decisions"
              variant="area"
              isDemoData={showDemoData}
              data={activityData as unknown as Array<Record<string, unknown>>}
              xAxisKey="label"
              dataKeys={[
                { key: 'approved', name: 'Approved', color: '#16A34A' },
                { key: 'needsReview', name: 'Needs Review', color: '#D97706' },
                { key: 'blocked', name: 'Blocked', color: '#DC2626' },
              ]}
            />
          </div>

          <div className="lg:col-span-4">
            <AnalyticsChart
              title="Content Type Distribution"
              subtitle="Volume split across media modalities"
              variant="donut"
              isDemoData={showDemoData}
              data={distributionData as unknown as Array<Record<string, unknown>>}
            />
          </div>
        </div>

        {/* Violation Category Chart + Recent Reports */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AnalyticsChart
              title="Violations by Policy Category"
              subtitle="Flagged frequency across configured safety rules"
              variant="bar"
              isDemoData={showDemoData}
              data={categoryData as unknown as Array<Record<string, unknown>>}
              xAxisKey="category"
              dataKeys={[
                { key: 'count', name: 'Flagged Items', color: '#7C3AED' },
              ]}
            />
          </div>

          <GlassCard className="lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#0F172A]">
                  Recent Reports
                </h3>
                {showDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
              </div>
              <button
                type="button"
                onClick={() => navigate('/app/history')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View All
              </button>
            </div>

            {records.length === 0 ? (
              <EmptyState
                title="No recent reports"
                description="Live reports will appear here once your backend processes submissions."
                actionLabel="Load Demo Data"
                onAction={() => setShowDemoData(true)}
              />
            ) : (
              <div className="space-y-2.5">
                {records.slice(0, 4).map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => navigate(`/app/reports/${rep.id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-all hover:border-[#2563EB]/30 hover:bg-white"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0F172A]">
                        {rep.contentName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {rep.contentType.toUpperCase()} •{' '}
                        {rep.primaryCategory === 'None'
                          ? 'No violations'
                          : rep.primaryCategory}
                      </p>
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
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#0F172A]">
                Recent Moderation Activity
              </h3>
              {showDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/history')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Full History &rarr;
            </button>
          </div>

          <DataTable
            data={records.slice(0, 6)}
            columns={recentColumns}
            rowKey={(r) => r.id}
            loading={loadingRecords && !showDemoData}
            pageSize={6}
            emptyTitle="No moderation activity available"
            emptyDescription="Upload content in the Content Scanner or enable Demo Data to explore sample visualizations."
            emptyActionLabel="Go to Content Scanner"
            onEmptyAction={() => navigate('/app/scanner')}
          />
        </section>
      </PageTransition>
    </DashboardLayout>
  );
}
