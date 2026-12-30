/**
 * Supabase Edge Function: `start-moderation`
 *
 * Security invariants:
 *  - JWT verification MUST remain enabled (do not pass --no-verify-jwt).
 *  - Derives user_id exclusively from verified Supabase session (`auth.getUser()`).
 *  - Uses the caller's authorized Supabase client for DB ownership checks and
 *    temporary (300s) Storage signed URL generation — never uses service_role.
 *  - Reads N8N_WEBHOOK_URL and N8N_WEBHOOK_SECRET strictly from Deno.env secrets.
 *  - Never exposes signed_url or private credentials in the frontend response.
 *  - Returns only a minimal job-accepted response after n8n acknowledges receipt.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SIGNED_URL_TTL_SECONDS = 300;

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      { ok: false, error: 'Method not allowed. Use POST.' },
      405
    );
  }

  try {
    // 1. Verify Bearer token header exists
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse(
        { ok: false, error: 'Missing or malformed Authorization header.' },
        401
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim();

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse(
        { ok: false, error: 'Supabase runtime environment is misconfigured.' },
        500
      );
    }

    // 2. Authenticate user via Supabase JWT (RLS applies using caller's session)
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        { ok: false, error: 'Invalid or expired Supabase session.' },
        401
      );
    }

    // Never trust any user_id supplied by the browser
    const authenticatedUserId = user.id;

    // 3. Parse and validate `content_id`
    let parsedBody: unknown;
    try {
      parsedBody = await req.json();
    } catch {
      return jsonResponse(
        { ok: false, error: 'Request body must be valid JSON.' },
        400
      );
    }

    const contentId =
      typeof parsedBody === 'object' &&
      parsedBody !== null &&
      'content_id' in parsedBody &&
      typeof (parsedBody as { content_id: unknown }).content_id === 'string'
        ? (parsedBody as { content_id: string }).content_id.trim()
        : '';

    if (!contentId || !UUID_REGEX.test(contentId)) {
      return jsonResponse(
        { ok: false, error: 'A valid UUID `content_id` is required.' },
        400
      );
    }

    // 4. Verify content record exists in `content_uploads` and belongs to user
    const { data: upload, error: uploadError } = await supabase
      .from('content_uploads')
      .select(
        'id, user_id, content_type, storage_bucket, storage_path, text_content, language, processing_status'
      )
      .eq('id', contentId)
      .eq('user_id', authenticatedUserId)
      .maybeSingle();

    if (uploadError) {
      return jsonResponse(
        {
          ok: false,
          error: 'Failed to query content_uploads record.',
        },
        500
      );
    }

    if (!upload || upload.user_id !== authenticatedUserId) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Content record not found or you do not have permission to moderate it.',
        },
        404
      );
    }

    // 5. Read actual bucket & path from content_uploads and generate 300s signed URL
    const mediaType = String(upload.content_type ?? '').trim().toLowerCase();
    const actualBucketName = String(upload.storage_bucket ?? '').trim();
    const actualStoragePath = String(upload.storage_path ?? '')
      .trim()
      .replace(/^\/+/, '');
    let verifiedSignedUrl: string | null = null;

    if (mediaType !== 'text') {
      if (!actualBucketName || !actualStoragePath) {
        return jsonResponse(
          {
            ok: false,
            error:
              'Content upload record is missing storage_bucket or storage_path.',
          },
          422
        );
      }

      // Defense-in-depth check matching storage RLS folder prefix `<auth.uid()>/...`
      if (!actualStoragePath.startsWith(`${authenticatedUserId}/`)) {
        return jsonResponse(
          {
            ok: false,
            error: 'Storage path does not belong to the authenticated user.',
          },
          403
        );
      }

      const { data, error } = await supabase.storage
        .from(actualBucketName)
        .createSignedUrl(actualStoragePath, SIGNED_URL_TTL_SECONDS);

      if (error) {
        await supabase
          .from('content_uploads')
          .update({ processing_status: 'Failed' })
          .eq('id', upload.id)
          .eq('user_id', authenticatedUserId);

        const errMsg = (error.message ?? '').toLowerCase();
        const status = errMsg.includes('not found')
          ? 404
          : errMsg.includes('unauthorized') || errMsg.includes('permission')
            ? 403
            : 500;

        return jsonResponse(
          {
            ok: false,
            error:
              'Supabase Storage failed to generate a temporary signed URL for this file.',
          },
          status
        );
      }

      const signedUrl = data?.signedUrl?.trim();

      if (!signedUrl || !/^https?:\/\//i.test(signedUrl)) {
        await supabase
          .from('content_uploads')
          .update({ processing_status: 'Failed' })
          .eq('id', upload.id)
          .eq('user_id', authenticatedUserId);

        return jsonResponse(
          {
            ok: false,
            error:
              'Signed URL generation returned an empty or invalid URL. Moderation aborted.',
          },
          500
        );
      }

      verifiedSignedUrl = signedUrl;
    }

    // 6. Read private n8n secrets (never exposed to browser)
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL')?.trim();
    const n8nWebhookSecret = Deno.env.get('N8N_WEBHOOK_SECRET')?.trim();

    if (!n8nWebhookUrl || !n8nWebhookSecret) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Server moderation secrets (N8N_WEBHOOK_URL / N8N_WEBHOOK_SECRET) are not configured.',
        },
        500
      );
    }

    let parsedWebhookUrl: URL;
    try {
      parsedWebhookUrl = new URL(n8nWebhookUrl);
      if (
        parsedWebhookUrl.protocol !== 'https:' &&
        parsedWebhookUrl.protocol !== 'http:'
      ) {
        throw new Error('Unsupported protocol');
      }
    } catch {
      console.error('n8n_url_invalid');
      return jsonResponse(
        {
          ok: false,
          error:
            'N8N_WEBHOOK_URL secret is not a valid HTTP/HTTPS URL. Verify your Supabase secret value.',
        },
        500
      );
    }

    if (
      parsedWebhookUrl.hostname === 'localhost' ||
      parsedWebhookUrl.hostname === '127.0.0.1' ||
      parsedWebhookUrl.hostname === '0.0.0.0'
    ) {
      console.error('n8n_url_localhost');
      return jsonResponse(
        {
          ok: false,
          error:
            'N8N_WEBHOOK_URL points to localhost, which Supabase Cloud Edge Functions cannot reach. Set N8N_WEBHOOK_URL to your public HTTPS n8n webhook URL.',
        },
        502
      );
    }

    const isTestWebhookPath =
      parsedWebhookUrl.pathname.includes('/webhook-test/');

    // 7. Dispatch POST request to n8n Production Webhook with signed_url
    const webhookPayload = {
      content_id: upload.id,
      user_id: authenticatedUserId,
      media_type: mediaType,
      storage_bucket: actualBucketName || null,
      storage_path: actualStoragePath || null,
      signed_url: verifiedSignedUrl,
      ...(mediaType === 'text'
        ? {
            text_content: upload.text_content ?? null,
            language: upload.language ?? 'Auto Detect',
          }
        : {}),
    };

    // Verify outgoing payload contains a non-empty signed_url for all media files
    if (
      mediaType !== 'text' &&
      (typeof webhookPayload.signed_url !== 'string' ||
        webhookPayload.signed_url.trim().length === 0)
    ) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Outgoing webhook payload validation failed: signed_url is empty.',
        },
        500
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    let n8nResponse: Response;
    try {
      n8nResponse = await fetch(parsedWebhookUrl.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Secret': n8nWebhookSecret,
        },
        body: JSON.stringify(webhookPayload),
        signal: controller.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      const isTimeout =
        fetchErr instanceof DOMException && fetchErr.name === 'AbortError';
      const safeReason =
        fetchErr instanceof Error
          ? fetchErr.message.replace(/https?:\/\/\S+/gi, '[URL_REDACTED]').slice(0, 120)
          : 'Network error';

      console.error('n8n_fetch_failed', { isTimeout, safeReason });

      await supabase
        .from('content_uploads')
        .update({ processing_status: 'Failed' })
        .eq('id', upload.id)
        .eq('user_id', authenticatedUserId);

      return jsonResponse(
        {
          ok: false,
          error: isTimeout
            ? 'n8n moderation webhook timed out after 15s.'
            : `Unable to reach n8n moderation webhook (${safeReason}).`,
        },
        isTimeout ? 504 : 502
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!n8nResponse.ok) {
      const upstreamStatus = n8nResponse.status;
      let safeDetail = '';
      try {
        const rawText = await n8nResponse.text();
        safeDetail = rawText
          .replace(/https?:\/\/\S+/gi, '[URL_REDACTED]')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 140);
      } catch {
        safeDetail = '';
      }

      console.error('n8n_webhook_rejected', {
        upstreamStatus,
        isTestWebhookPath,
        safeDetail,
      });

      await supabase
        .from('content_uploads')
        .update({ processing_status: 'Failed' })
        .eq('id', upload.id)
        .eq('user_id', authenticatedUserId);

      let hint = `n8n webhook rejected the moderation request (HTTP ${upstreamStatus})`;
      if (upstreamStatus === 401 || upstreamStatus === 403) {
        hint = `n8n webhook authentication failed (HTTP ${upstreamStatus}) — check that N8N_WEBHOOK_SECRET matches X-Webhook-Secret in n8n.`;
      } else if (upstreamStatus === 404) {
        hint = isTestWebhookPath
          ? 'n8n returned HTTP 404 because N8N_WEBHOOK_URL uses /webhook-test/ instead of Production /webhook/, or test listener is inactive.'
          : 'n8n returned HTTP 404 — ensure workflow CG-01-Main-Orchestrator is Published/Active and N8N_WEBHOOK_URL is the Production POST URL.';
      } else if (safeDetail) {
        hint = `${hint}: ${safeDetail}`;
      }

      return jsonResponse({ ok: false, error: hint }, 502);
    }

    // Drain upstream response body safely without echoing signed_url or upstream data
    try {
      await n8nResponse.body?.cancel();
    } catch {
      // Ignore stream cancellation error
    }

    // 8. Only after n8n acknowledges the request, update status to Queued
    //    and return ONLY the minimal job-accepted response (no signed_url exposed).
    const { error: statusUpdateError } = await supabase
      .from('content_uploads')
      .update({ processing_status: 'Queued' })
      .eq('id', upload.id)
      .eq('user_id', authenticatedUserId);

    return jsonResponse(
      {
        ok: true,
        status: 'accepted',
        processing_status: 'Queued',
        content_id: upload.id,
        user_id: authenticatedUserId,
        media_type: mediaType,
        message: statusUpdateError
          ? 'Moderation job accepted by workflow (status sync pending).'
          : 'Moderation job accepted by workflow.',
      },
      202
    );
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected internal server error.',
      },
      500
    );
  }
});
