import type { ApiEndpointDoc } from '../types';

export interface ApiConnectionInfo {
  connected: boolean;
  statusLabel: 'NOT CONNECTED' | 'CONNECTED';
  baseUrl: string;
  note: string;
}

export function getApiConnectionInfo(): ApiConnectionInfo {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const baseUrl = supabaseUrl
    ? `${supabaseUrl}/functions/v1/start-moderation`
    : 'Supabase Edge Function URL (Not Configured)';
  return {
    connected: false,
    statusLabel: 'NOT CONNECTED',
    baseUrl,
    note:
      'Edge Function `start-moderation` is implemented in supabase/functions/start-moderation/index.ts. Deploy it via Supabase CLI to connect authenticated moderation jobs to your private n8n webhook.',
  };
}

export const API_ENDPOINTS: ApiEndpointDoc[] = [
  {
    id: 'ep-image',
    method: 'POST',
    path: '/v1/moderate/image',
    title: 'Image Content Moderation',
    description:
      'Submit multipart/form-data image uploads (PNG, JPG, WEBP, GIF) for policy evaluation.',
    requestExample: `curl -X POST "https://api.contentguard.example/v1/moderate/image" \\
  -H "Authorization: Bearer <YOUR_API_KEY>" \\
  -F "file=@sample_upload.png" \\
  -F "policy_profile=default"`,
    responseExample: `{
  "request_id": "req_example_schema_01",
  "status": "completed",
  "decision": "APPROVED | BLOCKED | NEEDS_REVIEW",
  "detected_categories": [],
  "severity": "None",
  "confidence_score": null,
  "explanation": "Returned by live backend model upon integration."
}`,
  },
  {
    id: 'ep-video',
    method: 'POST',
    path: '/v1/moderate/video',
    title: 'Video Frame & Audio Moderation',
    description:
      'Queue MP4, WEBM, or MOV videos for frame-level visual checks and timestamped audio inspection.',
    requestExample: `curl -X POST "https://api.contentguard.example/v1/moderate/video" \\
  -H "Authorization: Bearer <YOUR_API_KEY>" \\
  -F "file=@clip.mp4" \\
  -F "webhook_url=https://your-app.com/webhooks/moderation"`,
    responseExample: `{
  "job_id": "job_example_schema_02",
  "processing_state": "Queued",
  "timestamps": [
    {
      "start_sec": 0,
      "end_sec": 0,
      "category": "CategoryName",
      "severity": "Medium"
    }
  ]
}`,
  },
  {
    id: 'ep-audio',
    method: 'POST',
    path: '/v1/moderate/audio',
    title: 'Audio Speech Moderation',
    description:
      'Analyze spoken audio streams (MP3, WAV, OGG, M4A) with automatic speech transcription.',
    requestExample: `curl -X POST "https://api.contentguard.example/v1/moderate/audio" \\
  -H "Authorization: Bearer <YOUR_API_KEY>" \\
  -F "file=@voice_note.mp3" \\
  -F "language=auto"`,
    responseExample: `{
  "request_id": "req_example_schema_03",
  "processing_state": "Completed",
  "language_detected": "Hinglish",
  "detected_text": "<transcribed_text_from_backend>",
  "decision": "APPROVED | BLOCKED | NEEDS_REVIEW"
}`,
  },
  {
    id: 'ep-text',
    method: 'POST',
    path: '/v1/moderate/text',
    title: 'Multilingual Text Moderation',
    description:
      'Evaluate text strings across English, Hindi, Hinglish, or Auto Detect mode.',
    requestExample: `fetch("https://api.contentguard.example/v1/moderate/text", {
  method: "POST",
  headers: {
    "Authorization": "Bearer <YOUR_API_KEY>",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    text: "Sample user message",
    language: "Auto Detect"
  })
});`,
    responseExample: `{
  "request_id": "req_example_schema_04",
  "decision": "APPROVED | BLOCKED | NEEDS_REVIEW",
  "detected_categories": [],
  "confidence_score": null
}`,
  },
  {
    id: 'ep-report',
    method: 'GET',
    path: '/v1/reports/:id',
    title: 'Fetch Moderation Report',
    description:
      'Retrieve full structured moderation metadata, decision status, and category breakdown by report ID.',
    requestExample: `curl -X GET "https://api.contentguard.example/v1/reports/rep_12345" \\
  -H "Authorization: Bearer <YOUR_API_KEY>"`,
    responseExample: `{
  "id": "rep_12345",
  "content_type": "image | video | audio | text",
  "processing_status": "Completed",
  "decision": "APPROVED"
}`,
  },
];

export function requestNewApiKey(params: {
  name: string;
  scopes: string[];
}): { ok: boolean; message: string } {
  if (params.name.trim().length < 3) {
    return {
      ok: false,
      message: 'Provide a descriptive key name (at least 3 characters).',
    };
  }
  if (params.scopes.length === 0) {
    return {
      ok: false,
      message: 'Select at least one API permission scope.',
    };
  }
  return {
    ok: false,
    message:
      'Backend API key provisioning is unavailable while status is NOT CONNECTED. Connect your backend service to issue real keys.',
  };
}
