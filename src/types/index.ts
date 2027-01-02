export type ContentType = 'image' | 'video' | 'audio' | 'text';

export type ModerationCategory =
  | 'Nudity'
  | 'Sexual / Explicit Content'
  | 'Abusive Language'
  | 'Hate Speech'
  | 'Harassment'
  | 'Threats'
  | 'Harmful Content';

export type PolicyCategoryKey =
  | 'Nudity'
  | 'Sexual Content'
  | 'Hate Speech'
  | 'Harassment'
  | 'Abusive Language'
  | 'Threats'
  | 'Harmful Content';

export type SupabaseBucketName =
  | 'original-media'
  | 'uploaded-images'
  | 'processed-audio'
  | 'extracted-frames'
  | 'repaired-videos';

export type ModerationDecision =
  | 'APPROVED'
  | 'BLOCKED'
  | 'NEEDS REVIEW'
  | 'FAILED'
  | 'PENDING';

export type ProcessingState =
  | 'Uploaded'
  | 'Queued'
  | 'Processing'
  | 'Completed'
  | 'Failed';

export type SeverityLevel = 'None' | 'Low' | 'Medium' | 'High' | 'Critical';

export type TextLanguage = 'Auto Detect' | 'English' | 'Hindi' | 'Hinglish';

export type PolicyAction = 'Approve' | 'Block' | 'Needs Review';

export type FindingSource = 'video_frame' | 'audio_track' | 'general';

export type ModalityStatus =
  | 'APPROVED'
  | 'BLOCKED'
  | 'NEEDS REVIEW'
  | 'PENDING'
  | 'FAILED'
  | 'NO AUDIO';

export type CrossModalConsistency =
  | 'CONSISTENT'
  | 'CONTRADICTORY'
  | 'UNCLEAR'
  | 'PARTIAL_INPUT';

export type CrossModalRecommendation =
  | 'APPROVED'
  | 'BLOCKED'
  | 'NEEDS_REVIEW';

export type CrossModalReportStatus =
  | 'COMPLETED'
  | 'PARTIAL_INPUT'
  | 'FAILED';

export interface CrossModalReport {
  id: string;
  uploadId: string;
  originalDecision: string;
  sceneContext: string;
  audioVisualConsistency: CrossModalConsistency;
  mismatchesDetected: string[];
  falsePositiveLikely: boolean;
  falsePositiveReason: string;
  contextualRiskLevel: SeverityLevel;
  confidenceScore: number | null;
  contextualRecommendation: CrossModalRecommendation;
  reasoning: string;
  status: CrossModalReportStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface VideoFrameCheckItem {
  frameNumber: number;
  timestampSeconds: number;
  severity: string;
  reason: string;
  flagged: boolean;
  categories: string[];
  storagePath?: string | null;
}

export interface VideoModalityBreakdown {
  framesStatus: ModalityStatus;
  framesSummary: string;
  framesAnalyzedCount?: number;
  frameResults?: VideoFrameCheckItem[];
  firstVisualViolationLabel?: string | null;
  audioStatus: ModalityStatus;
  audioSummary: string;
  audioLanguage?: string | null;
  firstAudioViolationLabel?: string | null;
  combinedVerdictReason: string;
}

export interface RepairActionItem {
  timestamp_start_seconds: number;
  timestamp_end_seconds: number;
  frame_number?: number;
  action: string;
  reason: string;
}

export interface ContentRepairPlan {
  id: string;
  uploadId: string;
  repairRequired: boolean;
  repairSummary: string;
  visualRepairs: RepairActionItem[];
  audioRepairs: RepairActionItem[];
  status: string;
  createdAt: string;
  repairedStorageBucket?: string | null;
  repairedStoragePath?: string | null;
  repairedFileSizeBytes?: number | null;
  repairedDurationSec?: number | null;
  repairedAt?: string | null;
}

export interface VideoTimestampFinding {
  startSec: number;
  endSec: number;
  category: ModerationCategory;
  note: string;
  severity: SeverityLevel;
  source?: FindingSource;
  frameStoragePath?: string | null;
  confidenceScore?: number | null;
}

export interface ModerationRecord {
  id: string;
  userId?: string;
  contentName: string;
  contentType: ContentType;
  fileSizeBytes: number | null;
  mimeType: string | null;
  durationSec?: number | null;
  uploadDate: string;
  processingStatus: ProcessingState;
  decision: ModerationDecision;
  detectedCategories: ModerationCategory[];
  primaryCategory: ModerationCategory | 'None';
  severityLevel: SeverityLevel;
  confidenceScore: number | null;
  explanation: string;
  detectedText?: string;
  language?: TextLanguage;
  timestamps?: VideoTimestampFinding[];
  rawMetadata?: Record<string, unknown> | null;
  repairPlan?: ContentRepairPlan | null;
  crossModalReport?: CrossModalReport | null;
  previewLabel?: string;
  textContent?: string;
  storageBucket?: string | null;
  storagePath?: string | null;
  signedPreviewUrl?: string | null;
  hasModerationResult?: boolean;
}

export interface PolicyRule {
  id: string;
  category: PolicyCategoryKey;
  description: string;
  enabled: boolean;
  severity: Exclude<SeverityLevel, 'None'>;
  confidenceThreshold: number;
  recommendedAction: PolicyAction;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'warning' | 'error' | 'info';
  durationMs?: number;
}

export interface UserProfile {
  fullName: string;
  email: string;
  organization: string;
  role: string;
  timezone: string;
}

export interface UserPreferences {
  defaultScanLanguage: TextLanguage;
  autoArchiveDays: number;
  strictModeAlerts: boolean;
  compactTables: boolean;
}

export interface NotificationPreferences {
  blockedContentEmail: boolean;
  needsReviewDigest: boolean;
  policyChangeAlerts: boolean;
  apiConnectionAlerts: boolean;
  inAppToasts: boolean;
}

export interface SecurityPreferences {
  twoFactorRequired: boolean;
  sessionTimeoutMinutes: number;
  auditLoggingEnabled: boolean;
  ipAllowlistNote: string;
}

export interface UserSettingsState {
  profile: UserProfile;
  preferences: UserPreferences;
  notifications: NotificationPreferences;
  security: SecurityPreferences;
}

export interface AuthServiceResult {
  ok: boolean;
  configured: boolean;
  message: string;
  requiresEmailConfirmation?: boolean;
  code:
    | 'AUTH_NOT_CONFIGURED'
    | 'VALIDATION_ERROR'
    | 'AUTH_ERROR'
    | 'EMAIL_CONFIRMATION_REQUIRED'
    | 'SUCCESS';
}

export interface ScanExecutionResult {
  ok: boolean;
  backendConnected: boolean;
  savedToDatabase?: boolean;
  uploadId?: string;
  storageBucket?: SupabaseBucketName | null;
  storagePath?: string | null;
  signedUrl?: string | null;
  processingState: ProcessingState;
  message: string;
  record?: ModerationRecord;
}

export interface ApiEndpointDoc {
  id: string;
  method: 'POST' | 'GET';
  path: string;
  title: string;
  description: string;
  requestExample: string;
  responseExample: string;
}

export interface ApiRequestLog {
  id: string;
  timestamp: string;
  endpoint: string;
  method: 'POST' | 'GET';
  statusCode: number;
  contentType: ContentType;
  latencyMs: number;
}
