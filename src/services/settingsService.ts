import { supabase } from '../lib/supabaseClient';
import type {
  NotificationPreferences,
  SecurityPreferences,
  TextLanguage,
  UserSettingsState,
} from '../types';
import { isValidEmail } from '../utils/formatters';

const SETTINGS_STORAGE_KEY = 'contentguard_user_settings_preview_v1';

export const DEFAULT_USER_SETTINGS: UserSettingsState = {
  profile: {
    fullName: 'ContentGuard User',
    email: '',
    organization: 'Trust & Safety Workspace',
    role: 'Moderation Policy Lead',
    timezone: 'UTC+05:30 (Asia/Kolkata)',
  },
  preferences: {
    defaultScanLanguage: 'Auto Detect',
    autoArchiveDays: 90,
    strictModeAlerts: true,
    compactTables: false,
  },
  notifications: {
    blockedContentEmail: true,
    needsReviewDigest: true,
    policyChangeAlerts: true,
    apiConnectionAlerts: true,
    inAppToasts: true,
  },
  security: {
    twoFactorRequired: true,
    sessionTimeoutMinutes: 60,
    auditLoggingEnabled: true,
    ipAllowlistNote: 'Managed via Supabase Auth',
  },
};

interface RawProfileRow {
  id: string;
  full_name: string;
  email: string;
  organization: string;
  role: string;
  timezone: string;
  default_scan_language: TextLanguage;
  auto_archive_days: number;
  strict_mode_alerts: boolean;
  compact_tables: boolean;
  notification_preferences: Partial<NotificationPreferences> | null;
  security_preferences: Partial<SecurityPreferences> | null;
}

export function loadLocalSettings(): UserSettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_USER_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<UserSettingsState>;
    return {
      profile: { ...DEFAULT_USER_SETTINGS.profile, ...parsed.profile },
      preferences: {
        ...DEFAULT_USER_SETTINGS.preferences,
        ...parsed.preferences,
      },
      notifications: {
        ...DEFAULT_USER_SETTINGS.notifications,
        ...parsed.notifications,
      },
      security: { ...DEFAULT_USER_SETTINGS.security, ...parsed.security },
    };
  } catch {
    return structuredClone(DEFAULT_USER_SETTINGS);
  }
}

export function validateUserSettings(state: UserSettingsState): {
  valid: boolean;
  error?: string;
} {
  if (state.profile.fullName.trim().length < 2) {
    return { valid: false, error: 'Full name must be at least 2 characters.' };
  }
  if (!isValidEmail(state.profile.email)) {
    return { valid: false, error: 'Please enter a valid contact email.' };
  }
  if (state.profile.organization.trim().length < 2) {
    return { valid: false, error: 'Organization name cannot be empty.' };
  }
  if (
    state.preferences.autoArchiveDays < 7 ||
    state.preferences.autoArchiveDays > 365
  ) {
    return {
      valid: false,
      error: 'Retention window must be between 7 and 365 days.',
    };
  }
  return { valid: true };
}

export function saveLocalSettings(state: UserSettingsState): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(state));
}

export function clearLocalPreviewData(): void {
  localStorage.removeItem(SETTINGS_STORAGE_KEY);
  localStorage.removeItem('contentguard_local_policy_preview_v1');
}

export async function fetchUserProfileFromSupabase(params: {
  userId: string;
  email: string;
  fullNameFallback?: string;
}): Promise<{
  schemaReady: boolean;
  settings: UserSettingsState;
  error?: string;
}> {
  const { userId, email, fullNameFallback } = params;
  const fallback = structuredClone(DEFAULT_USER_SETTINGS);
  fallback.profile.email = email;
  if (fullNameFallback) fallback.profile.fullName = fullNameFallback;

  if (!supabase || !userId) {
    return { schemaReady: false, settings: fallback };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    const msg = error.message.toLowerCase();
    const missing =
      error.code === '42P01' ||
      error.code === 'PGRST205' ||
      msg.includes('could not find the table');
    return {
      schemaReady: !missing,
      settings: fallback,
      error: error.message,
    };
  }

  if (!data) {
    // Upsert profile row if user signed up before SQL trigger was installed
    const { data: created, error: insertErr } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        full_name: fallback.profile.fullName,
        email: email || fallback.profile.email,
      })
      .select()
      .single();

    if (insertErr || !created) {
      return { schemaReady: true, settings: fallback };
    }

    return {
      schemaReady: true,
      settings: mapProfileRowToSettings(created as RawProfileRow),
    };
  }

  const mapped = mapProfileRowToSettings(data as RawProfileRow);
  saveLocalSettings(mapped);
  return { schemaReady: true, settings: mapped };
}

function mapProfileRowToSettings(row: RawProfileRow): UserSettingsState {
  return {
    profile: {
      fullName: row.full_name || DEFAULT_USER_SETTINGS.profile.fullName,
      email: row.email || DEFAULT_USER_SETTINGS.profile.email,
      organization: row.organization || DEFAULT_USER_SETTINGS.profile.organization,
      role: row.role || DEFAULT_USER_SETTINGS.profile.role,
      timezone: row.timezone || DEFAULT_USER_SETTINGS.profile.timezone,
    },
    preferences: {
      defaultScanLanguage: row.default_scan_language || 'Auto Detect',
      autoArchiveDays: row.auto_archive_days ?? 90,
      strictModeAlerts: row.strict_mode_alerts ?? true,
      compactTables: row.compact_tables ?? false,
    },
    notifications: {
      ...DEFAULT_USER_SETTINGS.notifications,
      ...(row.notification_preferences ?? {}),
    },
    security: {
      ...DEFAULT_USER_SETTINGS.security,
      ...(row.security_preferences ?? {}),
    },
  };
}

export async function saveUserProfileToSupabase(
  userId: string,
  state: UserSettingsState
): Promise<{
  ok: boolean;
  savedToDatabase: boolean;
  error?: string;
}> {
  saveLocalSettings(state);

  if (!supabase || !userId) {
    return { ok: true, savedToDatabase: false };
  }

  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    full_name: state.profile.fullName.trim(),
    email: state.profile.email.trim(),
    organization: state.profile.organization.trim(),
    role: state.profile.role.trim(),
    timezone: state.profile.timezone,
    default_scan_language: state.preferences.defaultScanLanguage,
    auto_archive_days: state.preferences.autoArchiveDays,
    strict_mode_alerts: state.preferences.strictModeAlerts,
    compact_tables: state.preferences.compactTables,
    notification_preferences: state.notifications,
    security_preferences: state.security,
  });

  if (error) {
    return {
      ok: false,
      savedToDatabase: false,
      error: error.message,
    };
  }

  return { ok: true, savedToDatabase: true };
}
