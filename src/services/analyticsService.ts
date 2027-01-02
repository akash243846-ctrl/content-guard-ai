import type { ModerationRecord } from '../types';

export interface TimeSeriesPoint {
  label: string;
  approved: number;
  blocked: number;
  needsReview: number;
  total: number;
}

export interface CategoryBreakdownItem {
  category: string;
  count: number;
}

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
  records: ModerationRecord[]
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
  liveRecords: ModerationRecord[] = []
): ContentTypeDistributionItem[] {
  if (liveRecords.length === 0) return [];

  const counts = {
    image: liveRecords.filter((r) => r.contentType === 'image').length,
    text: liveRecords.filter((r) => r.contentType === 'text').length,
    video: liveRecords.filter((r) => r.contentType === 'video').length,
    audio: liveRecords.filter((r) => r.contentType === 'audio').length,
  };

  return [
    { name: 'Images', value: counts.image, color: '#D2AA77' },
    { name: 'Text', value: counts.text, color: '#EDE3D5' },
    { name: 'Video', value: counts.video, color: '#4ADE80' },
    { name: 'Audio', value: counts.audio, color: '#E09153' },
  ].filter((item) => item.value > 0);
}

export function getActivitySeries(
  range: '7d' | '30d' | '6m',
  liveRecords: ModerationRecord[] = []
): TimeSeriesPoint[] {
  if (liveRecords.length === 0) return [];

  const now = Date.now();
  const cutoffMs =
    range === '7d'
      ? 7 * 86_400_000
      : range === '30d'
        ? 30 * 86_400_000
        : 180 * 86_400_000;

  const filtered = liveRecords.filter((rec) => {
    const t = Date.parse(rec.uploadDate);
    return Number.isNaN(t) || now - t <= cutoffMs;
  });

  const source = filtered.length > 0 ? filtered : liveRecords;
  const byBucket = new Map<string, TimeSeriesPoint>();

  for (const rec of source) {
    const d = new Date(rec.uploadDate);
    const label = Number.isNaN(d.getTime())
      ? 'Unknown'
      : range === '6m'
        ? new Intl.DateTimeFormat('en-US', {
            month: 'short',
            year: '2-digit',
          }).format(d)
        : new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
          }).format(d);

    const existing = byBucket.get(label) ?? {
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
    byBucket.set(label, existing);
  }

  return Array.from(byBucket.values()).reverse();
}

export function getViolationCategories(
  liveRecords: ModerationRecord[] = []
): CategoryBreakdownItem[] {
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
