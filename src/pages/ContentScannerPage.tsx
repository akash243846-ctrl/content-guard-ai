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
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { FileUploader } from '../components/FileUploader';
import { GlassCard } from '../components/GlassCard';
import { PageTransition } from '../components/PageTransition';
import { ScannerAnimation } from '../components/ScannerAnimation';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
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
  icon: typeof ImageIcon;
}> = [
  { id: 'image', label: 'Image Moderation', icon: ImageIcon },
  { id: 'media', label: 'Video & Audio', icon: Film },
  { id: 'text', label: 'Text Moderation', icon: FileText },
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
    policies,
    prependLiveRecord,
    refreshRecords,
    setShowDemoData,
  } = useAppContext();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<ScannerTabId>('image');
  const [mediaKind, setMediaKind] = useState<'video' | 'audio'>('video');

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
      setScannerState(isFailed ? 'Failed' : 'Completed');
      setScannerProgress(isFailed ? 0 : 100);
      setStatusMessage(
        trackedRecord.explanation ||
          `Moderation completed with decision: ${trackedRecord.decision}.`
      );
      setSubmissionOutcome((prev) =>
        prev && prev.uploadId === trackedRecord.id
          ? {
              ...prev,
              ok: !isFailed,
              message:
                trackedRecord.explanation ||
                `Final verdict received from backend: ${trackedRecord.decision}.`,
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
              : trackedRecord.explanation,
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
      setStatusMessage('n8n AI workflow is actively analyzing this content...');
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
      `${file.name} passed client-side image validation. Click Analyze Image to upload to private Supabase storage.`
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
      `${file.name} passed video + audio pre-validation. Click Analyze Video & Audio to extract frames & audio separately on the backend.`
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
      `${file.name} passed client-side audio validation. Click Analyze Audio to upload to private Supabase storage.`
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

    // When Login/Sign-in is disabled (user === null), validate and stage locally
    // without falsely hitting authenticated Supabase RLS or inventing AI results.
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
        isDemoData: false,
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
          'Content validated and staged locally (Login/Sign-in is currently disabled). No artificial AI verdict was generated.',
        language:
          resolvedContentType !== 'image' ? textLanguage : undefined,
        textContent: resolvedContentType === 'text' ? trimmedText : undefined,
        signedPreviewUrl:
          resolvedContentType !== 'text' && selectedFile
            ? URL.createObjectURL(selectedFile)
            : null,
      };

      prependLiveRecord(localRecord);
      setShowDemoData(false);

      const msg =
        'Content validated and staged locally. Login is currently disabled, so uploads are held in browser session state until authentication & backend AI are connected.';
      setStatusMessage(msg);
      setSubmissionOutcome({ ok: true, message: msg, uploadId: localId });
      addToast({
        title: 'Content Staged Locally',
        description: 'Added to Moderation History (no fake AI result generated).',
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
      setShowDemoData(false);
      prependLiveRecord(result.record);
      void refreshRecords();
      addToast({
        title:
          result.processingState === 'Queued'
            ? 'Moderation Job Queued'
            : result.processingState === 'Failed'
              ? 'Upload Saved — Webhook Failed'
              : 'Saved to Supabase',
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
      'Running radar & progress ring animation preview. No AI analysis is performed.'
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
      <PageTransition className="space-y-6">
        {/* Page Heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                Multi-Modal Content Scanner
              </h2>
              <StatusBadge status="CONNECTED" size="md" />
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              Upload images, videos, audio, and text into private user-scoped
              Supabase Storage and queue submissions for Edge Function analysis.
            </p>
          </div>

          <AnimatedButton
            variant="outline"
            size="sm"
            leftIcon={<Eye className="h-4 w-4 text-[#2563EB]" />}
            onClick={handleRunVisualAnimationPreview}
          >
            Preview Scanner Animation
          </AnimatedButton>
        </div>

        {/* 4 Content Tabs */}
        <div
          role="tablist"
          aria-label="Content Scanner Modalities"
          className="flex flex-wrap gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-2xs"
        >
          {SCANNER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSubmissionOutcome(null);
                }}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-colors sm:text-sm ${
                  active
                    ? 'text-[#2563EB]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scannerActiveTabPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2563EB]/10 via-[#4F46E5]/8 to-[#7C3AED]/10 ring-1 ring-[#2563EB]/20"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{tab.label}</span>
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
                    <h3 className="text-base font-bold text-[#0F172A]">
                      Image Moderation Upload
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Private Bucket: <code className="font-mono">uploaded-images</code>{' '}
                      &bull; PNG, JPG, WEBP, GIF up to 25 MB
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
                            className="max-h-72 rounded-xl border border-[#E2E8F0] object-contain shadow-xs"
                          />
                        </div>
                      )
                    }
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[#64748B]">
                      {imageFile
                        ? 'Stored privately under your user ID folder upon submission.'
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
                        <h3 className="text-base font-bold text-[#0F172A]">
                          Video &amp; Audio Moderation Upload
                        </h3>
                        <span className="rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          {mediaKind === 'video'
                            ? 'Video + Audio Track Mode'
                            : 'Audio Track Mode'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Videos (<code className="font-mono">original-media</code>, MP4/WEBM/MOV up to 200 MB) extract audio to{' '}
                        <code className="font-mono">processed-audio</code> and analyze frames (<code className="font-mono">extracted-frames</code>) &amp; speech separately. Standalone audio (<code className="font-mono">processed-audio</code>) is also supported here.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-[#2563EB]" />
                      <select
                        value={textLanguage}
                        onChange={(e) =>
                          setTextLanguage(e.target.value as TextLanguage)
                        }
                        aria-label="Audio speech language hint"
                        className="h-9 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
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
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMediaKind('video');
                        setAudioError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                        mediaKind === 'video'
                          ? 'bg-white text-[#2563EB] shadow-2xs ring-1 ring-[#2563EB]/20'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      <Video className="h-3.5 w-3.5" />
                      Video (Frames + Audio)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaKind('audio');
                        setVideoError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                        mediaKind === 'audio'
                          ? 'bg-white text-[#7C3AED] shadow-2xs ring-1 ring-[#7C3AED]/20'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" />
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
                            className="max-h-72 w-full rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]"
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
                            <span className="font-mono text-xs text-[#64748B]">
                              Duration:{' '}
                              {videoDuration !== null
                                ? formatDuration(videoDuration)
                                : 'Reading metadata...'}
                            </span>
                          </div>

                          {/* Dual-Stream Extraction Pipeline Info */}
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#2563EB]/20 bg-[#EFF6FF]/65 p-3">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                                <Video className="h-3.5 w-3.5" />
                                Stream 1: Video Frames
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                                Visual frames analyzed separately for nudity, explicit visuals &amp; harmful imagery (<code className="font-mono">extracted-frames</code>).
                              </p>
                            </div>
                            <div className="rounded-xl border border-[#7C3AED]/20 bg-[#F5F3FF]/75 p-3">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#6D28D9]">
                                <Mic className="h-3.5 w-3.5" />
                                Stream 2: Extracted Audio
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                                Audio track extracted (<code className="font-mono">processed-audio</code>) &amp; transcribed ({textLanguage}) for abuse, hate speech &amp; threats.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : mediaKind === 'audio' && audioPreviewUrl ? (
                        <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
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
                            <span className="font-mono text-xs text-[#64748B]">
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
                    <span className="text-xs text-[#64748B]">
                      {videoFile
                        ? 'Video + embedded audio ready for dual-stream n8n extraction.'
                        : audioFile
                          ? 'Audio playback active via HTML5 <audio> element.'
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
                      <h3 className="text-base font-bold text-[#0F172A]">
                        Multilingual Text Moderation
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Saved directly to <code className="font-mono">content_uploads</code>{' '}
                        across Hindi, English, Hinglish, or Auto Detect
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-[#2563EB]" />
                      <select
                        value={textLanguage}
                        onChange={(e) =>
                          setTextLanguage(e.target.value as TextLanguage)
                        }
                        aria-label="Select text language"
                        className="h-9 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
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
                      placeholder="Paste or type comments, captions, transcripts, or user messages in Hindi, English, or Hinglish..."
                      aria-label="Text content for moderation"
                      className={`w-full rounded-2xl border bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:ring-3 focus:outline-none ${
                        textError
                          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                          : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span
                        className={
                          textInput.length > MAX_TEXT_CHARS
                            ? 'font-semibold text-[#DC2626]'
                            : 'text-[#64748B]'
                        }
                      >
                        {textInput.length.toLocaleString()} /{' '}
                        {MAX_TEXT_CHARS.toLocaleString()} characters • Language:{' '}
                        <strong className="text-[#0F172A]">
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
                          className="inline-flex items-center gap-1 font-semibold text-[#DC2626] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Clear Text
                        </button>
                      )}
                    </div>
                    {textError && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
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
                          'Hello team, please review this multilingual sample text in English and Hinglish for policy validation.'
                        );
                        setTextError(null);
                      }}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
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

              {/* Honest Supabase Upload / Edge Function / Live n8n Result Banner */}
              {submissionOutcome && (
                <div
                  role="status"
                  className={`mt-5 rounded-2xl border p-4 ${
                    trackedRecord?.hasModerationResult
                      ? trackedRecord.decision === 'APPROVED'
                        ? 'border-[#16A34A]/30 bg-[#16A34A]/8 text-[#166534]'
                        : trackedRecord.decision === 'BLOCKED'
                          ? 'border-[#DC2626]/30 bg-[#DC2626]/8 text-[#991B1B]'
                          : trackedRecord.decision === 'NEEDS REVIEW'
                            ? 'border-[#D97706]/30 bg-[#D97706]/8 text-[#92400E]'
                            : 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]'
                      : submissionOutcome.ok
                        ? 'border-[#2563EB]/25 bg-[#EFF6FF]/80 text-[#1E3A8A]'
                        : 'border-[#DC2626]/30 bg-[#DC2626]/8 text-[#991B1B]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {trackedRecord?.hasModerationResult ? (
                      trackedRecord.decision === 'APPROVED' ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                      ) : trackedRecord.decision === 'NEEDS REVIEW' ? (
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
                      ) : (
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                      )
                    ) : submissionOutcome.ok ? (
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
                    ) : (
                      <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                    )}

                    <div className="min-w-0 flex-1 text-xs leading-relaxed">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold">
                            {trackedRecord?.hasModerationResult
                              ? 'AI Moderation Result Received'
                              : submissionOutcome.ok
                                ? submissionOutcome.uploadId?.startsWith('local-')
                                  ? 'Content Staged Locally'
                                  : 'Queued in n8n Workflow (Awaiting Result)'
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
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${loadingRecords ? 'animate-spin' : ''}`}
                              />
                              Check Live Status
                            </button>
                          )}
                      </div>

                      <p className="mt-1.5">{submissionOutcome.message}</p>

                      {trackedRecord?.hasModerationResult && (
                        <div className="mt-3 grid gap-2 rounded-xl border border-black/10 bg-white/85 p-3 text-[#0F172A] sm:grid-cols-3">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                              Confidence
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-bold">
                              {trackedRecord.confidenceScore !== null
                                ? `${Math.round(trackedRecord.confidenceScore * 100)}%`
                                : '—'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                              Severity
                            </span>
                            <p className="mt-0.5 text-sm font-bold">
                              {trackedRecord.severityLevel}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                              Primary Category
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
                                  className="rounded-lg border border-[#DC2626]/20 bg-[#FEE2E2]/50 px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}

                          {trackedRecord.detectedText && (
                            <div className="border-t border-[#E2E8F0] pt-2 sm:col-span-3">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                {trackedRecord.contentType === 'video'
                                  ? 'Extracted Audio Transcript'
                                  : trackedRecord.contentType === 'audio'
                                    ? 'Audio Speech Transcript'
                                    : 'Detected Text'}
                              </span>
                              <p className="mt-0.5 font-mono text-[11px] text-[#334155]">
                                {trackedRecord.detectedText}
                              </p>
                            </div>
                          )}

                          {trackedRecord.timestamps &&
                            trackedRecord.timestamps.length > 0 && (
                              <div className="border-t border-[#E2E8F0] pt-2 sm:col-span-3">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                  Frame &amp; Audio Track Findings (
                                  {trackedRecord.timestamps.length})
                                </span>
                                <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                                  {trackedRecord.timestamps
                                    .slice(0, 4)
                                    .map((finding, idx) => (
                                      <div
                                        key={idx}
                                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px]"
                                      >
                                        <span className="font-bold text-[#2563EB]">
                                          {finding.source === 'video_frame'
                                            ? 'Video Frame'
                                            : finding.source === 'audio_track'
                                              ? 'Audio Track'
                                              : 'Finding'}
                                        </span>{' '}
                                        &bull; {finding.category} (
                                        {finding.severity})
                                        {finding.note && (
                                          <p className="mt-0.5 truncate text-[#475569]">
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
                          <p className="mt-1.5 text-[11px] text-[#1D4ED8]/80">
                            Auto-checking Supabase every 3 seconds. Final verdict appears here automatically as soon as your n8n workflow saves to{' '}
                            <code className="font-mono font-semibold">moderation_results</code>.
                          </p>
                        )}

                      <div className="mt-2.5 flex flex-wrap gap-3">
                        {submissionOutcome.uploadId && (
                          <Link
                            to={`/app/reports/${submissionOutcome.uploadId}`}
                            className="font-bold text-[#2563EB] hover:underline"
                          >
                            {trackedRecord?.hasModerationResult
                              ? 'Open Full Moderation Report →'
                              : 'Open Saved Record Report →'}
                          </Link>
                        )}
                        <Link
                          to="/app/history"
                          className="font-bold text-[#7C3AED] hover:underline"
                        >
                          View Moderation History &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </GlassCard>

            {/* Supported Moderation Categories Reference */}
            <GlassCard>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-[#2563EB]" />
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Configured Policy Categories Checked
                  </h3>
                </div>
                <Link
                  to="/app/policies"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Adjust Rules
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUPPORTED_CATEGORIES.map((cat) => {
                  const rule = policies.find(
                    (p) =>
                      p.category.toLowerCase() === cat.toLowerCase() ||
                      (cat === 'Sexual / Explicit Content' &&
                        p.category === 'Sexual Content')
                  );
                  const enabled = rule ? rule.enabled : true;
                  return (
                    <span
                      key={cat}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        enabled
                          ? 'border-[#2563EB]/20 bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] line-through'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      {cat}
                    </span>
                  );
                })}
              </div>
            </GlassCard>
          </div>

          {/* Right: Live Light-Theme Scanner Animation & Pipeline */}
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
                  <p className="text-xs font-bold text-[#0F172A]">
                    Visual Scanner Preview Controls
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Preview scanning animations independently of Edge Function AI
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
      </PageTransition>
    </DashboardLayout>
  );
}
