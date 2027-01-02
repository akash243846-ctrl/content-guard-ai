import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Languages,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { ContentRepairPlanCard } from '../components/ContentRepairPlanCard';
import { CrossModalReportCard } from '../components/CrossModalReportCard';
import { FileUploader } from '../components/FileUploader';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { ScannerAnimation } from '../components/ScannerAnimation';
import { StatusBadge } from '../components/StatusBadge';
import { StudioHeroScene } from '../components/StudioHeroScene';
import { VideoModalitySummary } from '../components/VideoModalitySummary';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  deriveVideoModalityBreakdown,
  detectVideoOrAudioType,
  extractMediaDuration,
  MAX_TEXT_CHARS,
  submitContentForModeration,
  validateTextPayload,
  validateUploadFile,
} from '../services/moderationService';
import type { ContentType, ProcessingState, TextLanguage } from '../types';
import { formatDuration } from '../utils/formatters';

type ScannerTabId = 'image' | 'media' | 'text';

const SCANNER_TABS: Array<{
  id: ScannerTabId;
  label: string;
  subtitle: string;
  icon: typeof ImageIcon;
  imageSrc: string;
}> = [
  {
    id: 'image',
    label: 'Image Studio',
    subtitle: 'PNG, JPG, WEBP, GIF',
    icon: ImageIcon,
    imageSrc: '/photos/icon-image.png',
  },
  {
    id: 'media',
    label: 'Video & Audio Studio',
    subtitle: 'Frames, Speech & Safe MP4',
    icon: Film,
    imageSrc: '/photos/icon-video.png',
  },
  {
    id: 'text',
    label: 'Text Studio',
    subtitle: 'Posts, Captions & Scripts',
    icon: FileText,
    imageSrc: '/photos/icon-text.png',
  },
];

const SUPPORTED_CATEGORIES = [
  'Nudity',
  'Sexual / Explicit Content',
  'Abusive Language',
  'Hate Speech',
  'Harassment',
  'Threats',
  'Harmful Content',
];

const TEXT_LANGUAGES: TextLanguage[] = [
  'Auto Detect',
  'English',
  'Hindi',
  'Hinglish',
];

export function ContentScannerPage() {
  const {
    addToast,
    liveRecords,
    loadingRecords,
    repairPlanError,
    prependLiveRecord,
    refreshRecords,
  } = useAppContext();
  const { user } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<ScannerTabId>(() => {
    const t = searchParams.get('tab');
    return t === 'image' || t === 'media' || t === 'text' ? t : 'image';
  });
  const [mediaKind, setMediaKind] = useState<'video' | 'audio'>(() =>
    searchParams.get('mode') === 'audio' ? 'audio' : 'video'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    const m = searchParams.get('mode');
    if (t === 'image' || t === 'media' || t === 'text') {
      setActiveTab(t);
    }
    if (m === 'video' || m === 'audio') {
      setMediaKind(m);
    }
  }, [searchParams]);

  // Image State
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  // Video State
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Audio State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Text State
  const [textInput, setTextInput] = useState('');
  const [textLanguage, setTextLanguage] =
    useState<TextLanguage>('Auto Detect');
  const [textError, setTextError] = useState<string | null>(null);

  // Scanner Pipeline & Visual Preview State
  const [uploadProgress, setUploadProgress] = useState(0);
  const [scannerState, setScannerState] = useState<
    ProcessingState | 'Idle' | 'VisualPreview'
  >('Idle');
  const [scannerProgress, setScannerProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | undefined>(
    undefined
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [submissionOutcome, setSubmissionOutcome] = useState<{
    ok: boolean;
    message: string;
    uploadId?: string;
  } | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const notifiedResultIdsRef = useRef<Set<string>>(new Set());

  const trackedRecord =
    submissionOutcome?.uploadId &&
    !submissionOutcome.uploadId.startsWith('local-')
      ? liveRecords.find((r) => r.id === submissionOutcome.uploadId)
      : undefined;

  useEffect(() => {
    if (!trackedRecord) return;

    if (trackedRecord.hasModerationResult) {
      const isFailed = trackedRecord.decision === 'FAILED';
      const videoBreakdown =
        trackedRecord.contentType === 'video'
          ? deriveVideoModalityBreakdown(trackedRecord)
          : null;
      const summaryMessage =
        videoBreakdown?.combinedVerdictReason ||
        trackedRecord.explanation ||
        `Moderation completed with decision: ${trackedRecord.decision}.`;

      setScannerState(isFailed ? 'Failed' : 'Completed');
      setScannerProgress(isFailed ? 0 : 100);
      setStatusMessage(summaryMessage);
      setSubmissionOutcome((prev) =>
        prev && prev.uploadId === trackedRecord.id
          ? {
              ...prev,
              ok: !isFailed,
              message: summaryMessage,
            }
          : prev
      );

      if (!notifiedResultIdsRef.current.has(trackedRecord.id)) {
        notifiedResultIdsRef.current.add(trackedRecord.id);
        addToast({
          title: `Moderation Result: ${trackedRecord.decision}`,
          description:
            trackedRecord.primaryCategory !== 'None'
              ? `Category: ${trackedRecord.primaryCategory} • Severity: ${trackedRecord.severityLevel}`
              : summaryMessage,
          variant:
            trackedRecord.decision === 'APPROVED'
              ? 'success'
              : trackedRecord.decision === 'NEEDS REVIEW'
                ? 'warning'
                : 'error',
        });
      }
      return;
    }

    if (trackedRecord.processingStatus === 'Processing') {
      setScannerState('Processing');
      setScannerProgress(85);
      setStatusMessage('AI analysis engine is inspecting this content...');
    } else if (trackedRecord.processingStatus === 'Failed') {
      setScannerState('Failed');
      setScannerProgress(0);
      setStatusMessage(trackedRecord.explanation);
    }
  }, [trackedRecord, addToast]);

  const activeUrlsRef = useRef<{
    image: string | null;
    video: string | null;
    audio: string | null;
  }>({ image: null, video: null, audio: null });

  activeUrlsRef.current = {
    image: imagePreviewUrl,
    video: videoPreviewUrl,
    audio: audioPreviewUrl,
  };

  useEffect(() => {
    return () => {
      if (activeUrlsRef.current.image) {
        URL.revokeObjectURL(activeUrlsRef.current.image);
      }
      if (activeUrlsRef.current.video) {
        URL.revokeObjectURL(activeUrlsRef.current.video);
      }
      if (activeUrlsRef.current.audio) {
        URL.revokeObjectURL(activeUrlsRef.current.audio);
      }
      if (previewTimerRef.current) window.clearInterval(previewTimerRef.current);
    };
  }, []);

  const resetPipelineIndicators = () => {
    if (previewTimerRef.current) {
      window.clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setScannerState('Idle');
    setScannerProgress(0);
    setStatusMessage(undefined);
    setSubmissionOutcome(null);
  };

  const handleImageSelected = (file: File) => {
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      setImageError(check.error ?? 'Invalid image file.');
      addToast({
        title: 'Invalid Image File',
        description: check.error,
        variant: 'error',
      });
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageError(null);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setUploadProgress(0);
    setScannerState('Idle');
    setScannerProgress(100);
    setStatusMessage(
      `${file.name} passed validation. Click Analyze Image to run safety checks.`
    );
    setSubmissionOutcome(null);
  };

  const removeImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageError(null);
    setUploadProgress(0);
    resetPipelineIndicators();
  };

  const handleMediaSelected = async (file: File) => {
    const detected = detectVideoOrAudioType(file);
    if (!detected) {
      const msg = `Unsupported media format (${file.name}). Accepted video: MP4, WEBM, MOV; audio: MP3, WAV, OGG, M4A, AAC.`;
      setVideoError(msg);
      setAudioError(msg);
      addToast({
        title: 'Unsupported Media Format',
        description: msg,
        variant: 'error',
      });
      return;
    }

    if (detected === 'video') {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      setAudioFile(null);
      setAudioPreviewUrl(null);
      setAudioDuration(null);
      setAudioError(null);
      setAudioPlaying(false);
      setMediaKind('video');
      await handleVideoSelected(file);
    } else {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoFile(null);
      setVideoPreviewUrl(null);
      setVideoDuration(null);
      setVideoError(null);
      setVideoPlaying(false);
      setMediaKind('audio');
      await handleAudioSelected(file);
    }
  };

  const handleVideoSelected = async (file: File) => {
    const check = validateUploadFile(file, 'video');
    if (!check.valid) {
      setVideoError(check.error ?? 'Invalid video file.');
      addToast({
        title: 'Invalid Video File',
        description: check.error,
        variant: 'error',
      });
      return;
    }
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const url = URL.createObjectURL(file);
    setVideoError(null);
    setVideoFile(file);
    setVideoPreviewUrl(url);
    setVideoPlaying(false);
    setUploadProgress(0);
    setScannerState('Idle');
    setScannerProgress(100);
    setStatusMessage(
      `${file.name} passed video & audio pre-validation. Click Analyze Video & Audio to run dual-stream checks and automated repair if needed.`
    );
    setSubmissionOutcome(null);

    const dur = await extractMediaDuration(url, 'video');
    setVideoDuration(dur);
  };

  const removeVideo = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl(null);
    setVideoDuration(null);
    setVideoError(null);
    setVideoPlaying(false);
    setUploadProgress(0);
    resetPipelineIndicators();
  };

  const handleAudioSelected = async (file: File) => {
    const check = validateUploadFile(file, 'audio');
    if (!check.valid) {
      setAudioError(check.error ?? 'Invalid audio file.');
      addToast({
        title: 'Invalid Audio File',
        description: check.error,
        variant: 'error',
      });
      return;
    }
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    const url = URL.createObjectURL(file);
    setAudioError(null);
    setAudioFile(file);
    setAudioPreviewUrl(url);
    setAudioPlaying(false);
    setUploadProgress(0);
    setScannerState('Idle');
    setScannerProgress(100);
    setStatusMessage(
      `${file.name} passed validation. Click Analyze Audio to inspect spoken content.`
    );
    setSubmissionOutcome(null);

    const dur = await extractMediaDuration(url, 'audio');
    setAudioDuration(dur);
  };

  const removeAudio = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioFile(null);
    setAudioPreviewUrl(null);
    setAudioDuration(null);
    setAudioError(null);
    setAudioPlaying(false);
    setUploadProgress(0);
    resetPipelineIndicators();
  };

  const resolvedContentType: ContentType =
    activeTab === 'media' ? mediaKind : activeTab;

  const handleAnalyzeSubmit = async () => {
    if (previewTimerRef.current) {
      window.clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }

    if (resolvedContentType === 'text') {
      const check = validateTextPayload(textInput);
      if (!check.valid) {
        setTextError(check.error ?? 'Enter valid text.');
        addToast({
          title: 'Text Validation Required',
          description: check.error,
          variant: 'warning',
        });
        return;
      }
      setTextError(null);
    }

    const fileMap: Record<Exclude<ContentType, 'text'>, File | undefined> = {
      image: imageFile ?? undefined,
      video: videoFile ?? undefined,
      audio: audioFile ?? undefined,
    };

    const durationMap: Record<Exclude<ContentType, 'text'>, number | null> = {
      image: null,
      video: videoDuration,
      audio: audioDuration,
    };

    const selectedFile =
      resolvedContentType === 'text' ? undefined : fileMap[resolvedContentType];
    if (resolvedContentType !== 'text' && !selectedFile) {
      addToast({
        title: 'File Required',
        description:
          activeTab === 'media'
            ? 'Please select a video or audio file first.'
            : `Please select an ${resolvedContentType} file first.`,
        variant: 'warning',
      });
      return;
    }

    if (!user?.id) {
      setIsAnalyzing(true);
      setUploadProgress(40);
      setScannerState('Uploaded');
      await new Promise((r) => setTimeout(r, 250));
      setUploadProgress(100);
      setScannerProgress(100);
      setIsAnalyzing(false);

      const localId = `local-${Date.now()}`;
      const trimmedText = textInput.trim();
      const localRecord = {
        id: localId,
        hasModerationResult: false,
        contentName:
          resolvedContentType === 'text'
            ? `text_submission_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.txt`
            : selectedFile!.name,
        contentType: resolvedContentType,
        fileSizeBytes:
          resolvedContentType === 'text'
            ? new Blob([trimmedText]).size
            : selectedFile!.size,
        mimeType:
          resolvedContentType === 'text'
            ? 'text/plain'
            : selectedFile!.type || null,
        durationSec:
          resolvedContentType === 'text'
            ? null
            : durationMap[resolvedContentType],
        uploadDate: new Date().toISOString(),
        processingStatus: 'Uploaded' as const,
        decision: 'PENDING' as const,
        detectedCategories: [],
        primaryCategory: 'None' as const,
        severityLevel: 'None' as const,
        confidenceScore: null,
        explanation:
          'Content staged locally. Sign in to run live automated safety analysis and video repair.',
        language:
          resolvedContentType !== 'image' ? textLanguage : undefined,
        textContent: resolvedContentType === 'text' ? trimmedText : undefined,
        signedPreviewUrl:
          resolvedContentType !== 'text' && selectedFile
            ? URL.createObjectURL(selectedFile)
            : null,
      };

      prependLiveRecord(localRecord);

      const msg =
        'Content validated and staged locally. Sign in to submit media for live AI analysis and automated video repair.';
      setStatusMessage(msg);
      setSubmissionOutcome({ ok: true, message: msg, uploadId: localId });
      addToast({
        title: 'Content Staged Locally',
        description: 'Added to Moderation History.',
        variant: 'info',
      });
      return;
    }

    setIsAnalyzing(true);
    setSubmissionOutcome(null);
    setUploadProgress(15);
    setScannerState('Queued');
    setScannerProgress(30);

    const result = await submitContentForModeration({
      userId: user.id,
      contentType: resolvedContentType,
      file: selectedFile,
      durationSec:
        resolvedContentType === 'text' ? null : durationMap[resolvedContentType],
      text: resolvedContentType === 'text' ? textInput : undefined,
      language: resolvedContentType !== 'image' ? textLanguage : undefined,
      onProgress: (pct) => setUploadProgress(pct),
      onStateChange: (nextState) => {
        setScannerState(nextState);
        if (nextState === 'Uploaded') setScannerProgress(100);
        if (nextState === 'Queued') setScannerProgress(70);
        if (nextState === 'Failed') setScannerProgress(0);
      },
    });

    setIsAnalyzing(false);
    setStatusMessage(result.message);
    setSubmissionOutcome({
      ok: result.ok,
      message: result.message,
      uploadId: result.uploadId,
    });

    if (result.ok && result.record) {
      prependLiveRecord(result.record);
      void refreshRecords();
      addToast({
        title:
          result.processingState === 'Queued'
            ? 'Analysis Queued'
            : result.processingState === 'Failed'
              ? 'Submitted With Warning'
              : 'Content Submitted',
        description: result.message,
        variant: result.processingState === 'Failed' ? 'warning' : 'success',
      });
    } else {
      addToast({
        title: 'Upload Failed',
        description: result.message,
        variant: 'error',
      });
    }
  };

  const handleRunVisualAnimationPreview = () => {
    if (previewTimerRef.current) {
      window.clearInterval(previewTimerRef.current);
    }
    setSubmissionOutcome(null);
    setScannerState('VisualPreview');
    setScannerProgress(10);
    setStatusMessage(
      'Running radar & progress ring animation preview.'
    );

    let pct = 10;
    previewTimerRef.current = window.setInterval(() => {
      pct += 15;
      if (pct >= 100) {
        setScannerProgress(100);
        if (previewTimerRef.current) {
          window.clearInterval(previewTimerRef.current);
          previewTimerRef.current = null;
        }
      } else {
        setScannerProgress(pct);
      }
    }, 350);
  };

  const toggleVideoPlayback = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setVideoPlaying(true);
    } else {
      el.pause();
      setVideoPlaying(false);
    }
  };

  const toggleAudioPlayback = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setAudioPlaying(true);
    } else {
      el.pause();
      setAudioPlaying(false);
    }
  };

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/scanner-studio.jpg"
          sceneWord="SCANNER"
          eyebrow="Optical Darkroom Bench"
          title="Multi-Modal Content Scanner"
          subtitle="Submit images, videos, spoken speech, or text to check Approved, Blocked, or selective AI-Repaired status."
          iconSrc="/photos/icon-image.png"
          badge={<StatusBadge status="CONNECTED" size="md" />}
          nearPropSrc="/photos/near-2.png"
          compact
          actions={
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<Eye className="h-4 w-4 text-[#D2AA77]" />}
              onClick={handleRunVisualAnimationPreview}
            >
              Preview Scanner Animation
            </AnimatedButton>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

        {/* 3 Sculptural Content Modality Studio Cards */}
        <div
          role="tablist"
          aria-label="Content Scanner Modalities"
          className="grid gap-3 sm:grid-cols-3"
        >
          {SCANNER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const resolvedIcon =
              tab.id === 'media' && mediaKind === 'audio'
                ? '/photos/icon-audio.png'
                : tab.imageSrc;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchParams(
                    tab.id === 'media'
                      ? { tab: 'media', mode: mediaKind }
                      : { tab: tab.id }
                  );
                  setSubmissionOutcome(null);
                }}
                className={`group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border p-3.5 text-left backdrop-blur-xl transition-all duration-200 ${
                  active
                    ? 'border-[#D2AA77]/60 bg-[#241F1A]/85 shadow-[0_14px_30px_-10px_rgba(210,170,119,0.22)]'
                    : 'border-[#EDE3D5]/12 bg-[#1A1714]/68 hover:border-[#EDE3D5]/28 hover:bg-[#221E1A]/78'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scannerActiveTabPill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="pointer-events-none absolute inset-x-4 top-0 h-[2px] rounded-full bg-[#D2AA77]"
                  />
                )}
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border p-1 transition-transform duration-300 group-hover:scale-105 ${
                    active
                      ? 'border-[#D2AA77]/40 bg-[#141210]/90'
                      : 'border-[#EDE3D5]/10 bg-[#141210]/70'
                  }`}
                >
                  <img
                    src={resolvedIcon}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-bold ${
                      active
                        ? 'text-[#EDE3D5]'
                        : 'text-[#D6C7B3] group-hover:text-[#EDE3D5]'
                    }`}
                  >
                    {tab.label}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#A79986]">
                    {tab.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Scanner Main Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Upload / Input Console */}
          <div className="space-y-5 lg:col-span-7">
            <GlassCard elevated>
              {activeTab === 'image' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-[#EDE3D5]">
                      Image Moderation Upload
                    </h3>
                    <p className="text-xs text-[#C8B9A6]">
                      Accepted formats: PNG, JPG, WEBP, GIF up to 25 MB
                    </p>
                  </div>

                  <FileUploader
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    title="Drop an image to upload"
                    hint="Drag and drop PNG, JPG, WEBP, or GIF files up to 25 MB."
                    selectedFile={imageFile}
                    error={imageError}
                    uploadProgress={uploadProgress}
                    onFileSelected={handleImageSelected}
                    onRemoveFile={removeImage}
                    previewNode={
                      imagePreviewUrl && (
                        <div className="flex justify-center">
                          <img
                            src={imagePreviewUrl}
                            alt={imageFile?.name ?? 'Uploaded image preview'}
                            className="max-h-72 rounded-xl border border-[#EDE3D5]/14 object-contain"
                          />
                        </div>
                      )
                    }
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[#C8B9A6]">
                      {imageFile
                        ? 'Image ready for safety inspection.'
                        : 'Select an image file to upload.'}
                    </span>
                    <AnimatedButton
                      disabled={!imageFile}
                      loading={isAnalyzing}
                      leftIcon={<ScanSearch className="h-4 w-4" />}
                      onClick={handleAnalyzeSubmit}
                    >
                      Analyze Image
                    </AnimatedButton>
                  </div>
                </div>
              )}

              {activeTab === 'media' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#EDE3D5]">
                          Video &amp; Audio Moderation Upload
                        </h3>
                        <span className="rounded-full border border-[#D2AA77]/35 bg-[#D2AA77]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#D2AA77]">
                          {mediaKind === 'video'
                            ? 'Video + Audio Track Mode'
                            : 'Audio Track Mode'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#C8B9A6]">
                        Videos (MP4, WEBM, MOV up to 200 MB) check visual frames
                        and audio together, with automated AI repair when partial
                        violations are detected.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-[#D2AA77]" />
                      <select
                        value={textLanguage}
                        onChange={(e) =>
                          setTextLanguage(e.target.value as TextLanguage)
                        }
                        aria-label="Audio speech language hint"
                        className="h-9 rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3 text-xs font-semibold text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
                      >
                        {TEXT_LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            Audio: {lang}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Quick Selector for Video+Audio vs Standalone Audio */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#EDE3D5]/12 bg-[#151311]/80 p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMediaKind('video');
                        setSearchParams({ tab: 'media', mode: 'video' });
                        setAudioError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        mediaKind === 'video'
                          ? 'bg-[#D2AA77] text-[#171513] shadow-sm'
                          : 'text-[#C8B9A6] hover:text-[#EDE3D5]'
                      }`}
                    >
                      <img
                        src="/photos/icon-video.png"
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4 object-contain"
                      />
                      Video (Frames + Audio)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaKind('audio');
                        setSearchParams({ tab: 'media', mode: 'audio' });
                        setVideoError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        mediaKind === 'audio'
                          ? 'bg-[#D2AA77] text-[#171513] shadow-sm'
                          : 'text-[#C8B9A6] hover:text-[#EDE3D5]'
                      }`}
                    >
                      <img
                        src="/photos/icon-audio.png"
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4 object-contain"
                      />
                      Audio Only
                    </button>
                  </div>

                  <FileUploader
                    accept="video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/aac,.mp4,.webm,.mov,.mp3,.wav,.ogg,.m4a,.aac"
                    title={
                      mediaKind === 'video'
                        ? 'Drop a video (with audio) or any audio file'
                        : 'Drop an audio file or any video clip'
                    }
                    hint="Video: MP4, WEBM, MOV up to 200 MB • Audio: MP3, WAV, OGG, M4A, AAC up to 50 MB."
                    selectedFile={mediaKind === 'video' ? videoFile : audioFile}
                    error={mediaKind === 'video' ? videoError : audioError}
                    uploadProgress={uploadProgress}
                    onFileSelected={handleMediaSelected}
                    onRemoveFile={
                      mediaKind === 'video' ? removeVideo : removeAudio
                    }
                    metadataLine={
                      mediaKind === 'video'
                        ? videoDuration !== null
                          ? `Video + Audio Duration: ${formatDuration(videoDuration)}`
                          : undefined
                        : audioDuration !== null
                          ? `Audio Duration: ${formatDuration(audioDuration)}`
                          : undefined
                    }
                    previewNode={
                      mediaKind === 'video' && videoPreviewUrl ? (
                        <div className="space-y-3">
                          <video
                            ref={videoRef}
                            src={videoPreviewUrl}
                            controls
                            onPlay={() => setVideoPlaying(true)}
                            onPause={() => setVideoPlaying(false)}
                            onEnded={() => setVideoPlaying(false)}
                            className="max-h-72 w-full rounded-xl border border-[#EDE3D5]/14 bg-black"
                          />
                          <div className="flex items-center justify-between">
                            <AnimatedButton
                              variant="outline"
                              size="sm"
                              leftIcon={
                                videoPlaying ? (
                                  <Pause className="h-3.5 w-3.5" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" />
                                )
                              }
                              onClick={toggleVideoPlayback}
                            >
                              {videoPlaying ? 'Pause Video' : 'Play Video'}
                            </AnimatedButton>
                            <span className="font-mono text-xs text-[#C8B9A6]">
                              Duration:{' '}
                              {videoDuration !== null
                                ? formatDuration(videoDuration)
                                : 'Reading metadata...'}
                            </span>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#1A1714]/85 p-3">
                              <div className="flex items-center gap-2 text-xs font-bold text-[#D2AA77]">
                                <img
                                  src="/photos/icon-blur-frame.png"
                                  alt=""
                                  aria-hidden="true"
                                  className="h-5 w-5 object-contain"
                                />
                                Visual Inspection
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#C8B9A6]">
                                Frames scanned for explicit visuals, violence, and
                                harmful imagery with selective blur repair.
                              </p>
                            </div>
                            <div className="rounded-xl border border-[#EDE3D5]/12 bg-[#1A1714]/85 p-3">
                              <div className="flex items-center gap-2 text-xs font-bold text-[#D2AA77]">
                                <img
                                  src="/photos/icon-mute-audio.png"
                                  alt=""
                                  aria-hidden="true"
                                  className="h-5 w-5 object-contain"
                                />
                                Speech Inspection
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#C8B9A6]">
                                Spoken speech transcribed ({textLanguage}) for
                                abuse, hate speech &amp; threats with selective mute repair.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : mediaKind === 'audio' && audioPreviewUrl ? (
                        <div className="space-y-3 rounded-xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-4">
                          <audio
                            ref={audioRef}
                            src={audioPreviewUrl}
                            controls
                            onPlay={() => setAudioPlaying(true)}
                            onPause={() => setAudioPlaying(false)}
                            onEnded={() => setAudioPlaying(false)}
                            className="w-full"
                          />
                          <div className="flex items-center justify-between">
                            <AnimatedButton
                              variant="outline"
                              size="sm"
                              leftIcon={
                                audioPlaying ? (
                                  <Pause className="h-3.5 w-3.5" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" />
                                )
                              }
                              onClick={toggleAudioPlayback}
                            >
                              {audioPlaying ? 'Pause Audio' : 'Play Audio'}
                            </AnimatedButton>
                            <span className="font-mono text-xs text-[#C8B9A6]">
                              Duration:{' '}
                              {audioDuration !== null
                                ? formatDuration(audioDuration)
                                : 'Reading metadata...'}
                            </span>
                          </div>
                        </div>
                      ) : null
                    }
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[#C8B9A6]">
                      {videoFile
                        ? 'Video + embedded audio ready for dual-stream verification.'
                        : audioFile
                          ? 'Audio track ready for speech inspection.'
                          : 'Select a video (frames + audio) or audio file to upload.'}
                    </span>
                    <AnimatedButton
                      disabled={mediaKind === 'video' ? !videoFile : !audioFile}
                      loading={isAnalyzing}
                      leftIcon={<ScanSearch className="h-4 w-4" />}
                      onClick={handleAnalyzeSubmit}
                    >
                      {mediaKind === 'video'
                        ? 'Analyze Video & Audio'
                        : 'Analyze Audio'}
                    </AnimatedButton>
                  </div>
                </div>
              )}

              {activeTab === 'text' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#EDE3D5]">
                        Multilingual Text Moderation
                      </h3>
                      <p className="text-xs text-[#C8B9A6]">
                        Inspect text across Hindi, English, Hinglish, or Auto Detect
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-[#D2AA77]" />
                      <select
                        value={textLanguage}
                        onChange={(e) =>
                          setTextLanguage(e.target.value as TextLanguage)
                        }
                        aria-label="Select text language"
                        className="h-9 rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3 text-xs font-semibold text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
                      >
                        {TEXT_LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <textarea
                      rows={8}
                      value={textInput}
                      onChange={(e) => {
                        setTextInput(e.target.value);
                        if (textError) setTextError(null);
                      }}
                      placeholder="Paste or type comments, captions, transcripts, or messages in Hindi, English, or Hinglish..."
                      aria-label="Text content for moderation"
                      className={`w-full rounded-2xl border bg-[#151311] p-4 text-sm leading-relaxed text-[#EDE3D5] placeholder:text-[#9C8E7D] focus:ring-2 focus:outline-none ${
                        textError
                          ? 'border-red-500/60 focus:border-red-400 focus:ring-red-500/20'
                          : 'border-[#EDE3D5]/16 focus:border-[#D2AA77] focus:ring-[#D2AA77]/20'
                      }`}
                    />
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span
                        className={
                          textInput.length > MAX_TEXT_CHARS
                            ? 'font-semibold text-red-400'
                            : 'text-[#C8B9A6]'
                        }
                      >
                        {textInput.length.toLocaleString()} /{' '}
                        {MAX_TEXT_CHARS.toLocaleString()} characters • Language:{' '}
                        <strong className="text-[#EDE3D5]">
                          {textLanguage}
                        </strong>
                      </span>
                      {textInput.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTextInput('');
                            setTextError(null);
                            resetPipelineIndicators();
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-red-400 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Clear Text
                        </button>
                      )}
                    </div>
                    {textError && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {textError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTextInput(
                          'Hello team, please review this multilingual sample text in English and Hinglish for content safety check.'
                        );
                        setTextError(null);
                      }}
                      className="text-xs font-semibold text-[#D2AA77] hover:underline"
                    >
                      Insert Sample Text
                    </button>

                    <AnimatedButton
                      disabled={textInput.trim().length === 0}
                      loading={isAnalyzing}
                      leftIcon={<ScanSearch className="h-4 w-4" />}
                      onClick={handleAnalyzeSubmit}
                    >
                      Analyze Text
                    </AnimatedButton>
                  </div>
                </div>
              )}

              {/* Analysis Outcome Banner */}
              {submissionOutcome && (
                <div
                  role="status"
                  className={`mt-5 rounded-2xl border p-4 ${
                    trackedRecord?.hasModerationResult
                      ? trackedRecord.decision === 'APPROVED'
                        ? 'border-emerald-500/30 bg-[#1B221D] text-emerald-200'
                        : trackedRecord.decision === 'BLOCKED'
                          ? 'border-red-500/30 bg-[#231919] text-red-200'
                          : trackedRecord.decision === 'NEEDS REVIEW'
                            ? 'border-[#D2AA77]/35 bg-[#221E19] text-[#E6C79C]'
                            : 'border-[#EDE3D5]/16 bg-[#1E1B18] text-[#EDE3D5]'
                      : submissionOutcome.ok
                        ? 'border-[#D2AA77]/30 bg-[#221E19] text-[#EDE3D5]'
                        : 'border-red-500/30 bg-[#231919] text-red-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {trackedRecord?.hasModerationResult ? (
                      trackedRecord.decision === 'APPROVED' ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      ) : trackedRecord.decision === 'NEEDS REVIEW' ? (
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D2AA77]" />
                      ) : (
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                      )
                    ) : submissionOutcome.ok ? (
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#D2AA77]" />
                    ) : (
                      <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                    )}

                    <div className="min-w-0 flex-1 text-xs leading-relaxed">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-[#EDE3D5]">
                            {trackedRecord?.hasModerationResult
                              ? 'AI Moderation Result Received'
                              : submissionOutcome.ok
                                ? submissionOutcome.uploadId?.startsWith('local-')
                                  ? 'Content Staged Locally'
                                  : 'Submitted & Analyzing Content'
                                : 'Upload Could Not Complete'}
                          </p>
                          {trackedRecord && (
                            <>
                              <StatusBadge status={trackedRecord.decision} size="sm" />
                              <StatusBadge
                                status={trackedRecord.processingStatus}
                                size="sm"
                              />
                            </>
                          )}
                        </div>

                        {submissionOutcome.uploadId &&
                          !submissionOutcome.uploadId.startsWith('local-') &&
                          !trackedRecord?.hasModerationResult && (
                            <button
                              type="button"
                              onClick={() => void refreshRecords()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EDE3D5]/18 bg-[#171513] px-2.5 py-1 text-[11px] font-semibold text-[#D2AA77] hover:border-[#D2AA77]/45"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${loadingRecords ? 'animate-spin' : ''}`}
                              />
                              Check Live Status
                            </button>
                          )}
                      </div>

                      <p className="mt-1.5 text-[#C8B9A6]">{submissionOutcome.message}</p>

                      {trackedRecord?.hasModerationResult &&
                        trackedRecord.contentType === 'video' && (
                          <VideoModalitySummary
                            record={trackedRecord}
                            compact
                          />
                        )}

                      {trackedRecord?.crossModalReport && (
                        <CrossModalReportCard
                          report={trackedRecord.crossModalReport}
                          compact
                        />
                      )}

                      {trackedRecord?.repairPlan && (
                        <ContentRepairPlanCard plan={trackedRecord.repairPlan} />
                      )}

                      {trackedRecord?.decision === 'BLOCKED' &&
                        !trackedRecord?.repairPlan &&
                        repairPlanError && (
                          <div className="mt-3 rounded-xl border border-[#D2AA77]/35 bg-[#D2AA77]/12 p-3 text-xs text-[#E6C79C]">
                            <p className="font-bold">
                              Repair status currently unavailable
                            </p>
                            <p className="mt-0.5">{repairPlanError}</p>
                          </div>
                        )}

                      {trackedRecord?.hasModerationResult && (
                        <div className="mt-3 grid gap-2 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3 text-[#EDE3D5] sm:grid-cols-3">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
                              Confidence
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-bold">
                              {trackedRecord.confidenceScore !== null
                                ? `${Math.round(trackedRecord.confidenceScore * 100)}%`
                                : '—'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
                              Severity
                            </span>
                            <p className="mt-0.5 text-sm font-bold">
                              {trackedRecord.severityLevel}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
                              Primary Finding
                            </span>
                            <p className="mt-0.5 text-sm font-bold">
                              {trackedRecord.primaryCategory === 'None'
                                ? 'None detected'
                                : trackedRecord.primaryCategory}
                            </p>
                          </div>

                          {trackedRecord.detectedCategories.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1 sm:col-span-3">
                              {trackedRecord.detectedCategories.map((cat) => (
                                <span
                                  key={cat}
                                  className="rounded-lg border border-red-500/30 bg-red-500/12 px-2 py-0.5 text-[11px] font-semibold text-red-300"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}

                          {trackedRecord.detectedText && (
                            <div className="border-t border-[#EDE3D5]/10 pt-2 sm:col-span-3">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
                                {trackedRecord.contentType === 'video'
                                  ? 'Extracted Audio Transcript'
                                  : trackedRecord.contentType === 'audio'
                                    ? 'Audio Speech Transcript'
                                    : 'Detected Text'}
                              </span>
                              <p className="mt-0.5 font-mono text-[11px] text-[#EDE3D5]">
                                {trackedRecord.detectedText}
                              </p>
                            </div>
                          )}

                          {trackedRecord.timestamps &&
                            trackedRecord.timestamps.length > 0 && (
                              <div className="border-t border-[#EDE3D5]/10 pt-2 sm:col-span-3">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A79986]">
                                  Frame &amp; Audio Findings (
                                  {trackedRecord.timestamps.length})
                                </span>
                                <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                                  {trackedRecord.timestamps
                                    .slice(0, 4)
                                    .map((finding, idx) => (
                                      <div
                                        key={idx}
                                        className="rounded-lg border border-[#EDE3D5]/10 bg-[#1E1B18] px-2.5 py-1.5 text-[11px]"
                                      >
                                        <span className="font-bold text-[#D2AA77]">
                                          {finding.source === 'video_frame'
                                            ? 'Video Frame'
                                            : finding.source === 'audio_track'
                                              ? 'Audio Track'
                                              : 'Finding'}
                                        </span>{' '}
                                        &bull; {finding.category} (
                                        {finding.severity})
                                        {finding.note && (
                                          <p className="mt-0.5 truncate text-[#C8B9A6]">
                                            {finding.note}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )}
                        </div>
                      )}

                      {submissionOutcome.ok &&
                        !trackedRecord?.hasModerationResult &&
                        !submissionOutcome.uploadId?.startsWith('local-') && (
                          <p className="mt-1.5 text-[11px] text-[#D2AA77]/90">
                            Auto-refreshing every 3 seconds. Your Approved, Blocked,
                            or Repaired result will appear here as soon as analysis finishes.
                          </p>
                        )}

                      <div className="mt-2.5 flex flex-wrap gap-3">
                        {submissionOutcome.uploadId && (
                          <Link
                            to={`/app/reports/${submissionOutcome.uploadId}`}
                            className="font-bold text-[#D2AA77] hover:underline"
                          >
                            {trackedRecord?.hasModerationResult
                              ? 'Open Full Moderation Report →'
                              : 'Open Report Status →'}
                          </Link>
                        )}
                        <Link
                          to="/app/history"
                          className="font-bold text-[#EDE3D5] hover:text-[#D2AA77] hover:underline"
                        >
                          View Moderation History &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </GlassCard>

            {/* Safety Categories Reference (Read-Only for Users) */}
            <GlassCard>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-[#D2AA77]" />
                <h3 className="text-sm font-bold text-[#EDE3D5]">
                  Safety Categories Inspected
                </h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUPPORTED_CATEGORIES.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE3D5]/14 bg-[#171513] px-3 py-1.5 text-xs font-semibold text-[#EDE3D5]"
                  >
                    <Sparkles className="h-3 w-3 text-[#D2AA77]" />
                    {cat}
                  </span>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Right: Live Scanner Telemetry & Pipeline */}
          <div className="space-y-4 lg:col-span-5">
            <ScannerAnimation
              state={scannerState}
              progress={scannerProgress}
              statusMessage={statusMessage}
              isVisualPreviewOnly={scannerState === 'VisualPreview'}
            />

            <GlassCard padding="sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#EDE3D5]">
                    Scanner Animation Preview
                  </p>
                  <p className="text-[11px] text-[#C8B9A6]">
                    Test radar &amp; ring indicators locally
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <AnimatedButton
                    variant="outline"
                    size="sm"
                    onClick={handleRunVisualAnimationPreview}
                  >
                    Animate
                  </AnimatedButton>
                  <AnimatedButton
                    variant="ghost"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={resetPipelineIndicators}
                  >
                    Reset
                  </AnimatedButton>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
