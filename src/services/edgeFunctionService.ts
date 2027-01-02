import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import type { ContentType } from '../types';

export interface StartModerationResponse {
  ok: boolean;
  status: 'accepted' | 'error';
  processing_status?: 'Queued';
  content_id?: string;
  user_id?: string;
  media_type?: ContentType;
  message?: string;
  error?: string;
}

export interface EdgeFunctionTriggerResult {
  invoked: boolean;
  accepted: boolean;
  edgeFunctionReady: boolean;
  n8nConfigured: boolean;
  statusCode?: number;
  message: string;
}

/**
 * Invokes the authenticated Supabase Edge Function `start-moderation`.
 * Sends only `{ content_id }` — user_id, storage coordinates, and n8n secrets
 * are resolved strictly on the server.
 */
export async function triggerStartModeration(
  contentId: string
): Promise<EdgeFunctionTriggerResult> {
  if (!supabase) {
    return {
      invoked: false,
      accepted: false,
      edgeFunctionReady: false,
      n8nConfigured: false,
      message: 'Analysis service is temporarily unavailable.',
    };
  }

  try {
    const { data, error } =
      await supabase.functions.invoke<StartModerationResponse>(
        'start-moderation',
        {
          body: { content_id: contentId },
        }
      );

    if (error) {
      let statusCode: number | undefined;
      let detailedMessage = error.message;

      if (error instanceof FunctionsHttpError) {
        statusCode = error.context.status;
        try {
          const payload = (await error.context.json()) as {
            error?: string;
            message?: string;
          };
          if (payload?.error) detailedMessage = payload.error;
          else if (payload?.message) detailedMessage = payload.message;
        } catch {
          // Keep default error.message when upstream body isn't JSON
        }
      }

      if (statusCode === 404 && !detailedMessage.includes('Content record')) {
        return {
          invoked: false,
          accepted: false,
          edgeFunctionReady: false,
          n8nConfigured: false,
          statusCode,
          message:
            'Content saved, but the moderation service is temporarily unavailable. Please try again later.',
        };
      }

      return {
        invoked: statusCode !== undefined,
        accepted: false,
        edgeFunctionReady: statusCode !== undefined,
        n8nConfigured: statusCode !== 500,
        statusCode,
        message: detailedMessage,
      };
    }

    if (data?.ok && data.status === 'accepted') {
      return {
        invoked: true,
        accepted: true,
        edgeFunctionReady: true,
        n8nConfigured: true,
        statusCode: 202,
        message:
          data.message ??
          'Content submitted and queued for AI analysis.',
      };
    }

    return {
      invoked: true,
      accepted: false,
      edgeFunctionReady: true,
      n8nConfigured: false,
      message:
        data?.error ??
        'Moderation engine did not acknowledge the submission.',
    };
  } catch (err) {
    return {
      invoked: false,
      accepted: false,
      edgeFunctionReady: false,
      n8nConfigured: false,
      message:
        err instanceof Error
          ? err.message
          : 'Unable to reach the analysis service. Please try again.',
    };
  }
}
