import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnalyticsChart } from '../components/AnalyticsChart';
import { AnimatedButton } from '../components/AnimatedButton';
import { FilterDropdown } from '../components/FilterDropdown';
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
import { downloadJsonFile } from '../utils/formatters';

export function AnalyticsPage() {
  const { records, liveRecords, showDemoData, addToast } = useAppContext();
  const [range, setRange] = useState<'7d' | '30d' | '6m'>('7d');

  const stats = useMemo(
    () => computeDashboardStats(records, showDemoData),
    [records, showDemoData]
  );

  const activitySeries = useMemo(
    () => getActivitySeries(showDemoData, range, liveRecords),
    [showDemoData, range, liveRecords]
  );
  const monthlyTrends = useMemo(
    () => getActivitySeries(showDemoData, '6m', liveRecords),
    [showDemoData, liveRecords]
  );
  const typeDistribution = useMemo(
    () => getContentTypeDistribution(showDemoData, liveRecords),
    [showDemoData, liveRecords]
  );
  const violationCategories = useMemo(
    () => getViolationCategories(showDemoData, liveRecords),
    [showDemoData, liveRecords]
  );

  const handleExportAnalytics = () => {
    downloadJsonFile(`contentguard-analytics-${range}.json`, {
      exportedAt: new Date().toISOString(),
      isDemoData: showDemoData,
      dateRange: range,
      summary: stats,
      activitySeries,
      monthlyTrends,
      typeDistribution,
      violationCategories,
    });
    addToast({
      title: 'Analytics Snapshot Exported',
      description: showDemoData
        ? 'Downloaded illustrative DEMO DATA analytics JSON.'
        : liveRecords.length > 0
          ? 'Downloaded live Supabase analytics JSON.'
          : 'Downloaded empty live state analytics snapshot.',
      variant: 'success',
    });
  };

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                Reports &amp; Analytics
              </h2>
              {showDemoData && <StatusBadge status="DEMO DATA" size="md" />}
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              Interactive moderation trends, violation distribution, and rate
              metrics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              value={range}
              onChange={(v) => setRange(v as '7d' | '30d' | '6m')}
              options={[
                { label: 'Last 7 Days', value: '7d' },
                { label: 'Last 30 Days', value: '30d' },
                { label: 'Last 6 Months', value: '6m' },
              ]}
            />
            <AnimatedButton
              variant="outline"
              size="md"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleExportAnalytics}
            >
              Export Report
            </AnimatedButton>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Moderation Requests"
            value={stats.totalScanned}
            subtitle={
              showDemoData
                ? 'Illustrative demo request count'
                : 'No live requests recorded'
            }
            icon={<BarChart3 className="h-5 w-5" />}
            accentGradient="from-[#2563EB] to-[#7C3AED]"
            iconBgClass="bg-[#2563EB]/10 text-[#2563EB]"
            isDemoData={showDemoData}
          />
          <StatCard
            title="Approval Rate"
            value={stats.approvalRate}
            suffix="%"
            subtitle={`${stats.approvedCount.toLocaleString()} approved assets`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accentGradient="from-[#16A34A] to-[#06B6D4]"
            iconBgClass="bg-[#16A34A]/10 text-[#16A34A]"
            isDemoData={showDemoData}
          />
          <StatCard
            title="Block Rate"
            value={stats.blockRate}
            suffix="%"
            subtitle={`${stats.blockedCount.toLocaleString()} blocked violations`}
            icon={<XCircle className="h-5 w-5" />}
            accentGradient="from-[#DC2626] to-[#D97706]"
            iconBgClass="bg-[#DC2626]/10 text-[#DC2626]"
            isDemoData={showDemoData}
          />
          <StatCard
            title="Review Rate"
            value={stats.reviewRate}
            suffix="%"
            subtitle={`${stats.needsReviewCount.toLocaleString()} flagged for review`}
            icon={<AlertTriangle className="h-5 w-5" />}
            accentGradient="from-[#D97706] to-[#7C3AED]"
            iconBgClass="bg-[#D97706]/10 text-[#D97706]"
            isDemoData={showDemoData}
          />
        </section>

        {/* Charts Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <AnalyticsChart
              title="Moderation Activity Over Time"
              subtitle={`Filtered window: ${range.toUpperCase()}`}
              variant="area"
              isDemoData={showDemoData}
              data={activitySeries as unknown as Array<Record<string, unknown>>}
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
              subtitle="Share across Image, Text, Video, and Audio"
              variant="donut"
              isDemoData={showDemoData}
              data={
                typeDistribution as unknown as Array<Record<string, unknown>>
              }
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <AnalyticsChart
              title="Violations by Category"
              subtitle="Flagged policy counts across categories"
              variant="bar"
              isDemoData={showDemoData}
              data={
                violationCategories as unknown as Array<Record<string, unknown>>
              }
              xAxisKey="category"
              dataKeys={[
                { key: 'count', name: 'Violations', color: '#2563EB' },
              ]}
            />
          </div>

          <div className="lg:col-span-6">
            <AnalyticsChart
              title="Monthly Moderation Trends"
              subtitle="6-month illustrative trajectory (Jul – Dec)"
              variant="bar"
              isDemoData={showDemoData}
              data={monthlyTrends as unknown as Array<Record<string, unknown>>}
              xAxisKey="label"
              dataKeys={[
                { key: 'approved', name: 'Approved', color: '#16A34A' },
                { key: 'blocked', name: 'Blocked', color: '#DC2626' },
                { key: 'needsReview', name: 'Needs Review', color: '#D97706' },
              ]}
            />
          </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
