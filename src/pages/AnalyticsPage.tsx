import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnalyticsChart } from '../components/AnalyticsChart';
import { AnimatedButton } from '../components/AnimatedButton';
import { FilterDropdown } from '../components/FilterDropdown';
import { PageTransition } from '../components/PageTransition';
import { StudioHeroScene } from '../components/StudioHeroScene';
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
  const { records, addToast } = useAppContext();
  const [range, setRange] = useState<'7d' | '30d' | '6m'>('7d');

  const stats = useMemo(() => computeDashboardStats(records), [records]);

  const activitySeries = useMemo(
    () => getActivitySeries(range, records),
    [range, records]
  );
  const monthlyTrends = useMemo(
    () => getActivitySeries('6m', records),
    [records]
  );
  const typeDistribution = useMemo(
    () => getContentTypeDistribution(records),
    [records]
  );
  const violationCategories = useMemo(
    () => getViolationCategories(records),
    [records]
  );

  const handleExportAnalytics = () => {
    downloadJsonFile(`contentguard-analytics-${range}.json`, {
      exportedAt: new Date().toISOString(),
      dateRange: range,
      summary: stats,
      activitySeries,
      monthlyTrends,
      typeDistribution,
      violationCategories,
    });
    addToast({
      title: 'Analytics Snapshot Exported',
      description:
        records.length > 0
          ? 'Downloaded your workspace analytics JSON.'
          : 'Downloaded empty workspace analytics snapshot.',
      variant: 'success',
    });
  };

  const summaryMetrics = [
    {
      label: 'Total Moderation Scans',
      value: stats.totalScanned.toLocaleString(),
      detail: 'Your uploaded submissions',
      iconSrc: '/photos/icon-analytics.png',
    },
    {
      label: 'Approval Rate',
      value: `${stats.approvalRate}%`,
      detail: `${stats.approvedCount.toLocaleString()} approved assets`,
      iconSrc: '/photos/icon-approved.png',
    },
    {
      label: 'Block Rate',
      value: `${stats.blockRate}%`,
      detail: `${stats.blockedCount.toLocaleString()} blocked violations`,
      iconSrc: '/photos/icon-blocked.png',
    },
    {
      label: 'Pending / Repair Review',
      value: `${stats.reviewRate}%`,
      detail: `${stats.needsReviewCount.toLocaleString()} items in review`,
      iconSrc: '/photos/icon-repair.png',
    },
  ];

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/analytics-studio.jpg"
          sceneWord="METRICS"
          eyebrow="Optical Calibration Lab"
          title="Reports & Analytics"
          subtitle="Moderation volume, approval shares, violation classifications, and time-series safety distribution across every media format."
          iconSrc="/photos/icon-analytics.png"
          nearPropSrc="/photos/near-3.png"
          compact
          actions={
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
          }
          telemetryStrip={
            <div className="grid divide-y divide-[#EDE3D5]/10 overflow-hidden rounded-2xl border border-[#EDE3D5]/12 bg-[#161412]/72 backdrop-blur-xl sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {summaryMetrics.map((m) => (
                <div key={m.label} className="flex items-center gap-4 px-5 py-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EDE3D5]/10 bg-[#110F0D]/80 p-1">
                    <img
                      src={m.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)]"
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
                </div>
              ))}
            </div>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

        {/* Charts Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <AnalyticsChart
              title="Moderation Activity Over Time"
              subtitle={`Filtered window: ${range.toUpperCase()}`}
              variant="area"
              data={activitySeries as unknown as Array<Record<string, unknown>>}
              xAxisKey="label"
              dataKeys={[
                { key: 'approved', name: 'Approved', color: '#22C55E' },
                { key: 'needsReview', name: 'Flagged / Review', color: '#D2AA77' },
                { key: 'blocked', name: 'Blocked', color: '#EF4444' },
              ]}
            />
          </div>

          <div className="lg:col-span-4">
            <AnalyticsChart
              title="Content Type Distribution"
              subtitle="Share across Image, Text, Video, and Audio"
              variant="donut"
              data={
                typeDistribution as unknown as Array<Record<string, unknown>>
              }
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <AnalyticsChart
              title="Detected Safety Categories"
              subtitle="Flagged counts across content categories"
              variant="bar"
              data={
                violationCategories as unknown as Array<Record<string, unknown>>
              }
              xAxisKey="category"
              dataKeys={[
                { key: 'count', name: 'Violations', color: '#D2AA77' },
              ]}
            />
          </div>

          <div className="lg:col-span-6">
            <AnalyticsChart
              title="Monthly Moderation Trends"
              subtitle="6-month activity overview"
              variant="bar"
              data={monthlyTrends as unknown as Array<Record<string, unknown>>}
              xAxisKey="label"
              dataKeys={[
                { key: 'approved', name: 'Approved', color: '#22C55E' },
                { key: 'blocked', name: 'Blocked', color: '#EF4444' },
                { key: 'needsReview', name: 'Flagged / Review', color: '#D2AA77' },
              ]}
            />
          </div>
        </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
