import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  ''
).trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

export function getSupabaseConfigSummary() {
  const missing: string[] = [];
  if (!supabaseUrl) missing.push('VITE_SUPABASE_URL');
  if (!supabasePublishableKey) missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');

  return {
    configured: missing.length === 0,
    url: supabaseUrl,
    hasPublishableKey: Boolean(supabasePublishableKey),
    missingEnvVars: missing,
  };
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.'
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? getSupabaseClient()
  : null;

export interface SupabaseHealthResult {
  reachable: boolean;
  authHealthy: boolean;
  tablesReady: boolean;
  storageReady: boolean;
  detail: string;
}

/**
 * Checks live connectivity to the configured Supabase project without
 * assuming SQL tables or storage buckets already exist.
 */
export async function checkSupabaseConnection(): Promise<SupabaseHealthResult> {
  if (!supabase) {
    return {
      reachable: false,
      authHealthy: false,
      tablesReady: false,
      storageReady: false,
      detail: 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  let authHealthy = false;
  let tablesReady = false;
  let storageReady = false;
  const notes: string[] = [];

  try {
    const { error: sessionErr } = await supabase.auth.getSession();
    authHealthy = !sessionErr;
    if (sessionErr) notes.push(`Auth check: ${sessionErr.message}`);
  } catch (err) {
    notes.push(
      `Auth unreachable: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }

  try {
    const { error: dbErr, status } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);

    if (!dbErr) {
      tablesReady = true;
    } else if (
      status === 404 ||
      dbErr.code === '42P01' ||
      dbErr.code === 'PGRST205' ||
      dbErr.message.toLowerCase().includes('could not find the table')
    ) {
      tablesReady = false;
      notes.push('SQL tables not created yet (run 001_contentguard_schema.sql).');
    } else {
      // Non-404 response (e.g. RLS permission) means table exists
      tablesReady = true;
    }
  } catch (err) {
    notes.push(
      `Database check failed: ${err instanceof Error ? err.message : 'Unknown'}`
    );
  }

  try {
    const { data, error: storageErr } = await supabase.storage.listBuckets();
    if (!storageErr && Array.isArray(data)) {
      const required = [
        'original-media',
        'uploaded-images',
        'processed-audio',
        'extracted-frames',
      ];
      const names = new Set(data.map((b) => b.name));
      storageReady = required.every((name) => names.has(name));
      if (!storageReady) {
        notes.push(
          'Some private storage buckets are not visible or not created yet (run 002_storage_buckets.sql).'
        );
      }
    } else if (storageErr) {
      notes.push(`Storage check: ${storageErr.message}`);
    }
  } catch {
    storageReady = false;
  }

  return {
    reachable: authHealthy,
    authHealthy,
    tablesReady,
    storageReady,
    detail:
      notes.length > 0
        ? notes.join(' ')
        : 'Supabase Auth, database schema, and storage buckets are ready.',
  };
}
