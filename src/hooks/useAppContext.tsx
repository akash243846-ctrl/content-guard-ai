import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabaseClient';
import { DEMO_MODERATION_RECORDS } from '../services/demoFixtures';
import { fetchUserModerationRecords } from '../services/moderationService';
import {
  fetchUserPoliciesFromSupabase,
  loadLocalPolicies,
  resetPoliciesToDefault,
  saveUserPoliciesToSupabase,
} from '../services/policyService';
import {
  clearLocalPreviewData,
  DEFAULT_USER_SETTINGS,
  fetchUserProfileFromSupabase,
  loadLocalSettings,
  saveUserProfileToSupabase,
} from '../services/settingsService';
import type {
  ModerationRecord,
  PolicyRule,
  ToastMessage,
  UserSettingsState,
} from '../types';
import { useAuth } from './useAuth';

interface AppContextValue {
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  /** Controls whether illustrative DEMO DATA fixtures are displayed vs real Supabase records */
  showDemoData: boolean;
  setShowDemoData: (show: boolean) => void;

  records: ModerationRecord[];
  liveRecords: ModerationRecord[];
  loadingRecords: boolean;
  schemaReady: boolean;
  refreshRecords: (options?: { silent?: boolean }) => Promise<void>;
  prependLiveRecord: (record: ModerationRecord) => void;

  policies: PolicyRule[];
  updatePolicies: (next: PolicyRule[]) => Promise<{ savedToDatabase: boolean; error?: string }>;
  resetPolicies: () => Promise<void>;

  settings: UserSettingsState;
  updateSettings: (next: UserSettingsState) => Promise<{ savedToDatabase: boolean; error?: string }>;
  resetAllLocalPreview: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDemoData, setShowDemoData] = useState(false);

  const [liveRecords, setLiveRecords] = useState<ModerationRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [schemaReady, setSchemaReady] = useState(true);

  const [policies, setPolicies] = useState<PolicyRule[]>(() =>
    loadLocalPolicies()
  );
  const [settings, setSettings] = useState<UserSettingsState>(() =>
    loadLocalSettings()
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const next: ToastMessage = { ...toast, id };
      setToasts((prev) => [next, ...prev].slice(0, 4));
      const duration = toast.durationMs ?? 4200;
      setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  const refreshRecords = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!user?.id) {
        setLiveRecords([]);
        return;
      }
      if (!options?.silent) {
        setLoadingRecords(true);
      }
      const res = await fetchUserModerationRecords(user.id);
      setSchemaReady(res.schemaReady);
      setLiveRecords(res.records);
      if (!options?.silent) {
        setLoadingRecords(false);
      }
    },
    [user?.id]
  );

  // Load user's Supabase profile, policies, and moderation records when authenticated
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setLiveRecords([]);
      return;
    }

    let cancelled = false;

    const hydrateWorkspace = async () => {
      const fullNameMeta = (user.user_metadata?.full_name as string | undefined) ?? '';
      const [profileRes, policyRes] = await Promise.all([
        fetchUserProfileFromSupabase({
          userId: user.id,
          email: user.email ?? '',
          fullNameFallback: fullNameMeta,
        }),
        fetchUserPoliciesFromSupabase(user.id),
      ]);

      if (cancelled) return;
      setSettings(profileRes.settings);
      setPolicies(policyRes.rules);
      setSchemaReady(profileRes.schemaReady && policyRes.schemaReady);

      await refreshRecords();
    };

    void hydrateWorkspace();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id, user?.email, user?.user_metadata, refreshRecords]);

  // Subscribe to Supabase Realtime updates for content_uploads & moderation_results
  useEffect(() => {
    if (!supabase || !isAuthenticated || !user?.id) {
      return;
    }

    const channel = supabase
      .channel(`moderation-sync-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'content_uploads',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void refreshRecords({ silent: true });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'moderation_results',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void refreshRecords({ silent: true });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [isAuthenticated, user?.id, refreshRecords]);

  // Smart fallback polling while any Supabase job is awaiting n8n completion
  const hasPendingBackendJobs = useMemo(
    () =>
      liveRecords.some(
        (r) =>
          !r.id.startsWith('local-') &&
          !r.hasModerationResult &&
          (r.processingStatus === 'Uploaded' ||
            r.processingStatus === 'Queued' ||
            r.processingStatus === 'Processing')
      ),
    [liveRecords]
  );

  useEffect(() => {
    if (!isAuthenticated || !user?.id || !hasPendingBackendJobs) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void refreshRecords({ silent: true });
    }, 3000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, user?.id, hasPendingBackendJobs, refreshRecords]);

  const prependLiveRecord = useCallback((record: ModerationRecord) => {
    setLiveRecords((prev) => [
      record,
      ...prev.filter((item) => item.id !== record.id),
    ]);
  }, []);

  const updatePolicies = useCallback(
    async (next: PolicyRule[]) => {
      setPolicies(next);
      if (!user?.id) {
        return { savedToDatabase: false };
      }
      const res = await saveUserPoliciesToSupabase(user.id, next);
      return { savedToDatabase: res.savedToDatabase, error: res.error };
    },
    [user?.id]
  );

  const resetPolicies = useCallback(async () => {
    const defaults = resetPoliciesToDefault();
    setPolicies(defaults);
    if (user?.id) {
      await saveUserPoliciesToSupabase(user.id, defaults);
    }
  }, [user?.id]);

  const updateSettings = useCallback(
    async (next: UserSettingsState) => {
      setSettings(next);
      if (!user?.id) {
        return { savedToDatabase: false };
      }
      const res = await saveUserProfileToSupabase(user.id, next);
      return { savedToDatabase: res.savedToDatabase, error: res.error };
    },
    [user?.id]
  );

  const resetAllLocalPreview = useCallback(() => {
    clearLocalPreviewData();
    setPolicies(resetPoliciesToDefault());
    setSettings(structuredClone(DEFAULT_USER_SETTINGS));
  }, []);

  const records = useMemo(
    () => (showDemoData ? DEMO_MODERATION_RECORDS : liveRecords),
    [showDemoData, liveRecords]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      toasts,
      addToast,
      dismissToast,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileMenuOpen,
      setMobileMenuOpen,
      showDemoData,
      setShowDemoData,
      records,
      liveRecords,
      loadingRecords,
      schemaReady,
      refreshRecords,
      prependLiveRecord,
      policies,
      updatePolicies,
      resetPolicies,
      settings,
      updateSettings,
      resetAllLocalPreview,
    }),
    [
      toasts,
      addToast,
      dismissToast,
      sidebarCollapsed,
      mobileMenuOpen,
      showDemoData,
      records,
      liveRecords,
      loadingRecords,
      schemaReady,
      refreshRecords,
      prependLiveRecord,
      policies,
      updatePolicies,
      resetPolicies,
      settings,
      updateSettings,
      resetAllLocalPreview,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
