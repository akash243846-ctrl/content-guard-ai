import type { ModerationRecord } from '../types';
import {
  DEMO_CATEGORY_BREAKDOWN,
  DEMO_DAILY_ACTIVITY,
  DEMO_MONTHLY_TRENDS,
  type TimeSeriesPoint,
} from './demoFixtures';

export interface DashboardStats {
  totalScanned: number;
  approvedCount: number;
  blockedCount: number;
  needsReviewCount: number;
  failedCount: number;
  approvalRate: number;
  blockRate: number;
  reviewRate: number;
}

export interface ContentTypeDistributionItem {
  name: string;
  value: number;
  color: string;
}

export function computeDashboardStats(
  records: ModerationRecord[],
  useDemoSummaryTotals: boolean
): DashboardStats {
  if (records.length === 0) {
    return {
      totalScanned: 0,
      approvedCount: 0,
      blockedCount: 0,
      needsReviewCount: 0,
      failedCount: 0,
      approvalRate: 0,
      blockRate: 0,
      reviewRate: 0,
    };
  }

  if (useDemoSummaryTotals) {
    const approvedCount = DEMO_DAILY_ACTIVITY.reduce((a, b) => a + b.approved, 0);
    const blockedCount = DEMO_DAILY_ACTIVITY.reduce((a, b) => a + b.blocked, 0);
    const needsReviewCount = DEMO_DAILY_ACTIVITY.reduce(
      (a, b) => a + b.needsReview,
      0
    );
    const totalScanned = approvedCount + blockedCount + needsReviewCount;
    return {
      totalScanned,
      approvedCount,
      blockedCount,
      needsReviewCount,
      failedCount: records.filter((r) => r.decision === 'FAILED').length,
      approvalRate: Number(((approvedCount / totalScanned) * 100).toFixed(1)),
      blockRate: Number(((blockedCount / totalScanned) * 100).toFixed(1)),
      reviewRate: Number(((needsReviewCount / totalScanned) * 100).toFixed(1)),
    };
  }

  const totalScanned = records.length;
  const approvedCount = records.filter((r) => r.decision === 'APPROVED').length;
  const blockedCount = records.filter((r) => r.decision === 'BLOCKED').length;
  const needsReviewCount = records.filter(
    (r) => r.decision === 'NEEDS REVIEW'
  ).length;
  const failedCount = records.filter((r) => r.decision === 'FAILED').length;

  return {
    totalScanned,
    approvedCount,
    blockedCount,
    needsReviewCount,
    failedCount,
    approvalRate: Number(((approvedCount / totalScanned) * 100).toFixed(1)),
    blockRate: Number(((blockedCount / totalScanned) * 100).toFixed(1)),
    reviewRate: Number(((needsReviewCount / totalScanned) * 100).toFixed(1)),
  };
}

export function getContentTypeDistribution(
  useDemoData: boolean,
  liveRecords: ModerationRecord[] = []
): ContentTypeDistributionItem[] {
  if (useDemoData) {
    return [
      { name: 'Images', value: 520, color: '#2563EB' },
      { name: 'Text', value: 465, color: '#7C3AED' },
      { name: 'Video', value: 274, color: '#06B6D4' },
      { name: 'Audio', value: 165, color: '#16A34A' },
    ];
  }

  if (liveRecords.length === 0) return [];

  const counts = {
    image: liveRecords.filter((r) => r.contentType === 'image').length,
    text: liveRecords.filter((r) => r.contentType === 'text').length,
    video: liveRecords.filter((r) => r.contentType === 'video').length,
    audio: liveRecords.filter((r) => r.contentType === 'audio').length,
  };

  return [
    { name: 'Images', value: counts.image, color: '#2563EB' },
    { name: 'Text', value: counts.text, color: '#7C3AED' },
    { name: 'Video', value: counts.video, color: '#06B6D4' },
    { name: 'Audio', value: counts.audio, color: '#16A34A' },
  ].filter((item) => item.value > 0);
}

export function getActivitySeries(
  useDemoData: boolean,
  range: '7d' | '30d' | '6m',
  liveRecords: ModerationRecord[] = []
): TimeSeriesPoint[] {
  if (useDemoData) {
    if (range === '6m') return DEMO_MONTHLY_TRENDS;
    if (range === '30d') return DEMO_MONTHLY_TRENDS.slice(-4);
    return DEMO_DAILY_ACTIVITY;
  }

  if (liveRecords.length === 0) return [];

  const byDay = new Map<string, TimeSeriesPoint>();
  for (const rec of liveRecords) {
    const d = new Date(rec.uploadDate);
    const label = Number.isNaN(d.getTime())
      ? 'Unknown'
      : new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
        }).format(d);

    const existing = byDay.get(label) ?? {
      label,
      approved: 0,
      blocked: 0,
      needsReview: 0,
      total: 0,
    };

    if (rec.decision === 'APPROVED') existing.approved += 1;
    else if (rec.decision === 'BLOCKED') existing.blocked += 1;
    else if (rec.decision === 'NEEDS REVIEW') existing.needsReview += 1;
    existing.total += 1;
    byDay.set(label, existing);
  }

  return Array.from(byDay.values()).reverse();
}

export function getViolationCategories(
  useDemoData: boolean,
  liveRecords: ModerationRecord[] = []
) {
  if (useDemoData) return DEMO_CATEGORY_BREAKDOWN;
  if (liveRecords.length === 0) return [];

  const counts = new Map<string, number>();
  for (const rec of liveRecords) {
    for (const cat of rec.detectedCategories) {
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries()).map(([category, count]) => ({
    category,
    count,
  }));
}
