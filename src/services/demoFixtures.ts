import type { ApiRequestLog, ModerationRecord } from '../types';

/**
 * Clearly marked illustrative DEMO DATA fixtures used exclusively to demonstrate
 * dashboard visualizations, tables, and moderation report UI layouts.
 * These records do NOT represent real AI moderation outputs from uploaded content.
 */
export const DEMO_MODERATION_RECORDS: ModerationRecord[] = [
  {
    id: 'demo-rep-1001',
    isDemoData: true,
    contentName: 'autumn_campaign_banner.png',
    contentType: 'image',
    fileSizeBytes: 1_842_500,
    mimeType: 'image/png',
    uploadDate: '2026-12-28T14:22:00.000Z',
    processingStatus: 'Completed',
    decision: 'APPROVED',
    detectedCategories: [],
    primaryCategory: 'None',
    severityLevel: 'None',
    confidenceScore: 0.98,
    explanation:
      'DEMO DATA: Illustrative sample showing an image asset passing configured Nudity, Sexual Content, and Harmful Content policy thresholds with no violation triggers.',
    detectedText: 'Seasonal Cloud Summit 2026 — Register Now',
    previewLabel: 'Illustrative marketing banner placeholder (Demo Fixture)',
  },
  {
    id: 'demo-rep-1002',
    isDemoData: true,
    contentName: 'community_clip_episode_14.mp4',
    contentType: 'video',
    fileSizeBytes: 24_680_000,
    mimeType: 'video/mp4',
    durationSec: 138,
    uploadDate: '2026-12-28T11:05:00.000Z',
    processingStatus: 'Completed',
    decision: 'BLOCKED',
    detectedCategories: ['Harassment', 'Abusive Language', 'Threats'],
    primaryCategory: 'Threats',
    severityLevel: 'High',
    confidenceScore: 0.94,
    explanation:
      'DEMO DATA: Illustrative sample demonstrating timestamped video moderation findings where severe abusive language and threat indicators exceeded the configured block threshold.',
    detectedText: '[Transcript excerpt placeholder for demo UI verification]',
    timestamps: [
      {
        startSec: 24,
        endSec: 31,
        category: 'Abusive Language',
        note: 'Demo transcript marker indicating policy-violating profanity.',
        severity: 'Medium',
      },
      {
        startSec: 89,
        endSec: 98,
        category: 'Threats',
        note: 'Demo marker indicating targeted threat language requiring automated block.',
        severity: 'High',
      },
    ],
    previewLabel: 'Illustrative video timeline fixture (Demo Data)',
  },
  {
    id: 'demo-rep-1003',
    isDemoData: true,
    contentName: 'podcast_guest_segment.mp3',
    contentType: 'audio',
    fileSizeBytes: 6_420_000,
    mimeType: 'audio/mpeg',
    durationSec: 215,
    uploadDate: '2026-12-27T18:40:00.000Z',
    processingStatus: 'Completed',
    decision: 'NEEDS REVIEW',
    detectedCategories: ['Hate Speech', 'Harassment'],
    primaryCategory: 'Hate Speech',
    severityLevel: 'Medium',
    confidenceScore: 0.67,
    explanation:
      'DEMO DATA: Illustrative sample showing medium-confidence audio transcript signals routed to human moderation review.',
    detectedText:
      '[Illustrative Hinglish/English transcript excerpt flagged for contextual human verification]',
    language: 'Hinglish',
    previewLabel: 'Illustrative audio waveform fixture (Demo Data)',
  },
  {
    id: 'demo-rep-1004',
    isDemoData: true,
    contentName: 'forum_comment_batch_482.txt',
    contentType: 'text',
    fileSizeBytes: 1_240,
    mimeType: 'text/plain',
    uploadDate: '2026-12-27T09:15:00.000Z',
    processingStatus: 'Completed',
    decision: 'BLOCKED',
    detectedCategories: ['Abusive Language', 'Harassment'],
    primaryCategory: 'Abusive Language',
    severityLevel: 'High',
    confidenceScore: 0.91,
    explanation:
      'DEMO DATA: Illustrative sample displaying multilingual text classification across Hinglish and English policy rules.',
    detectedText: '[Redacted sample comment text for safe UI display]',
    textContent:
      '[DEMO TEXT SAMPLE — Redacted illustrative user-generated comment containing policy-violating harassment tokens]',
    language: 'Hinglish',
  },
  {
    id: 'demo-rep-1005',
    isDemoData: true,
    contentName: 'product_tutorial_walkthrough.mp4',
    contentType: 'video',
    fileSizeBytes: 18_300_000,
    mimeType: 'video/mp4',
    durationSec: 94,
    uploadDate: '2026-12-26T16:50:00.000Z',
    processingStatus: 'Completed',
    decision: 'APPROVED',
    detectedCategories: [],
    primaryCategory: 'None',
    severityLevel: 'None',
    confidenceScore: 0.99,
    explanation:
      'DEMO DATA: Illustrative clean video scan demonstrating frame and audio track inspection with zero flagged intervals.',
    previewLabel: 'Illustrative clean video fixture (Demo Data)',
  },
  {
    id: 'demo-rep-1006',
    isDemoData: true,
    contentName: 'user_avatar_upload_8821.jpg',
    contentType: 'image',
    fileSizeBytes: 740_200,
    mimeType: 'image/jpeg',
    uploadDate: '2026-12-26T08:12:00.000Z',
    processingStatus: 'Completed',
    decision: 'NEEDS REVIEW',
    detectedCategories: ['Nudity', 'Sexual / Explicit Content'],
    primaryCategory: 'Nudity',
    severityLevel: 'Medium',
    confidenceScore: 0.62,
    explanation:
      'DEMO DATA: Illustrative borderline visual moderation case routed to the Needs Review queue based on threshold configuration.',
    previewLabel: 'Illustrative borderline image review fixture (Demo Data)',
  },
  {
    id: 'demo-rep-1007',
    isDemoData: true,
    contentName: 'regional_voice_note_hi.wav',
    contentType: 'audio',
    fileSizeBytes: 3_110_400,
    mimeType: 'audio/wav',
    durationSec: 46,
    uploadDate: '2026-12-25T19:30:00.000Z',
    processingStatus: 'Failed',
    decision: 'FAILED',
    detectedCategories: [],
    primaryCategory: 'None',
    severityLevel: 'None',
    confidenceScore: null,
    explanation:
      'DEMO DATA: Illustrative failed job demonstrating error state handling when upstream audio decoding encounters a corrupted header.',
    language: 'Hindi',
  },
  {
    id: 'demo-rep-1008',
    isDemoData: true,
    contentName: 'marketplace_listing_copy.txt',
    contentType: 'text',
    fileSizeBytes: 860,
    mimeType: 'text/plain',
    uploadDate: '2026-12-24T13:10:00.000Z',
    processingStatus: 'Completed',
    decision: 'APPROVED',
    detectedCategories: [],
    primaryCategory: 'None',
    severityLevel: 'None',
    confidenceScore: 0.97,
    explanation:
      'DEMO DATA: Illustrative clean text submission evaluated under Hindi/English auto-detection.',
    textContent:
      'DEMO DATA: Ergonomic aluminum laptop stand with adjustable viewing height and non-slip silicone pads.',
    language: 'Auto Detect',
  },
  {
    id: 'demo-rep-1009',
    isDemoData: true,
    contentName: 'creator_livestream_highlight.webm',
    contentType: 'video',
    fileSizeBytes: 31_400_000,
    mimeType: 'video/webm',
    durationSec: 175,
    uploadDate: '2026-12-23T21:05:00.000Z',
    processingStatus: 'Completed',
    decision: 'BLOCKED',
    detectedCategories: ['Harmful Content', 'Threats'],
    primaryCategory: 'Harmful Content',
    severityLevel: 'Critical',
    confidenceScore: 0.96,
    explanation:
      'DEMO DATA: Illustrative critical violation showing automated blocking and video timestamp extraction.',
    timestamps: [
      {
        startSec: 41,
        endSec: 53,
        category: 'Harmful Content',
        note: 'Demo visual safety trigger on frame segment.',
        severity: 'Critical',
      },
    ],
  },
  {
    id: 'demo-rep-1010',
    isDemoData: true,
    contentName: 'support_chat_transcript.txt',
    contentType: 'text',
    fileSizeBytes: 2_190,
    mimeType: 'text/plain',
    uploadDate: '2026-12-22T10:45:00.000Z',
    processingStatus: 'Completed',
    decision: 'APPROVED',
    detectedCategories: [],
    primaryCategory: 'None',
    severityLevel: 'None',
    confidenceScore: 0.99,
    explanation:
      'DEMO DATA: Illustrative approved customer interaction transcript.',
    textContent:
      'DEMO DATA: Thank you for confirming the order status. Please let us know if you need invoice updates.',
    language: 'English',
  },
];

export interface TimeSeriesPoint {
  label: string;
  approved: number;
  blocked: number;
  needsReview: number;
  total: number;
}

export const DEMO_DAILY_ACTIVITY: TimeSeriesPoint[] = [
  { label: 'Dec 22', approved: 118, blocked: 14, needsReview: 19, total: 151 },
  { label: 'Dec 23', approved: 142, blocked: 18, needsReview: 22, total: 182 },
  { label: 'Dec 24', approved: 135, blocked: 11, needsReview: 16, total: 162 },
  { label: 'Dec 25', approved: 164, blocked: 23, needsReview: 27, total: 214 },
  { label: 'Dec 26', approved: 189, blocked: 19, needsReview: 24, total: 232 },
  { label: 'Dec 27', approved: 176, blocked: 26, needsReview: 31, total: 233 },
  { label: 'Dec 28', approved: 204, blocked: 21, needsReview: 25, total: 250 },
];

export const DEMO_MONTHLY_TRENDS: TimeSeriesPoint[] = [
  { label: 'Jul', approved: 1820, blocked: 210, needsReview: 280, total: 2310 },
  { label: 'Aug', approved: 2150, blocked: 245, needsReview: 315, total: 2710 },
  { label: 'Sep', approved: 2490, blocked: 260, needsReview: 340, total: 3090 },
  { label: 'Oct', approved: 2780, blocked: 295, needsReview: 365, total: 3440 },
  { label: 'Nov', approved: 3120, blocked: 310, needsReview: 390, total: 3820 },
  { label: 'Dec', approved: 3490, blocked: 332, needsReview: 412, total: 4234 },
];

export const DEMO_CATEGORY_BREAKDOWN = [
  { category: 'Abusive Language', count: 142 },
  { category: 'Harassment', count: 98 },
  { category: 'Hate Speech', count: 74 },
  { category: 'Sexual / Explicit', count: 61 },
  { category: 'Nudity', count: 48 },
  { category: 'Threats', count: 35 },
  { category: 'Harmful Content', count: 29 },
];

export const DEMO_API_LOGS: ApiRequestLog[] = [
  {
    id: 'demo-log-01',
    timestamp: '2026-12-28T14:22:01Z',
    endpoint: '/v1/moderate/image',
    method: 'POST',
    statusCode: 200,
    contentType: 'image',
    latencyMs: 312,
    isDemoData: true,
  },
  {
    id: 'demo-log-02',
    timestamp: '2026-12-28T11:05:14Z',
    endpoint: '/v1/moderate/video',
    method: 'POST',
    statusCode: 202,
    contentType: 'video',
    latencyMs: 485,
    isDemoData: true,
  },
  {
    id: 'demo-log-03',
    timestamp: '2026-12-27T09:15:08Z',
    endpoint: '/v1/moderate/text',
    method: 'POST',
    statusCode: 200,
    contentType: 'text',
    latencyMs: 118,
    isDemoData: true,
  },
];
