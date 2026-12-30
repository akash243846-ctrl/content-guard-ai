import {
  AlertCircle,
  Bell,
  Database,
  Download,
  KeyRound,
  Lock,
  Save,
  Sliders,
  Trash2,
  UserCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { PasswordField } from '../components/PasswordField';
import { StatusBadge } from '../components/StatusBadge';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  getAuthConfigStatus,
  updatePasswordForSignedInUser,
} from '../services/authService';
import {
  DEFAULT_USER_SETTINGS,
  validateUserSettings,
} from '../services/settingsService';
import type { TextLanguage, UserSettingsState } from '../types';
import { downloadJsonFile } from '../utils/formatters';

interface SettingsPageProps {
  focusSection?: 'profile' | 'all';
}

function SettingToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
      <div>
        <p className="text-xs font-bold text-[#0F172A] sm:text-sm">{label}</p>
        <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage({ focusSection = 'all' }: SettingsPageProps) {
  const { settings, updateSettings, resetAllLocalPreview, addToast } =
    useAppContext();
  const { isAuthenticated } = useAuth();

  const [draft, setDraft] = useState<UserSettingsState>(() =>
    structuredClone(settings)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(settings));
  }, [settings]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  // Password management state (connected to Supabase Auth)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordBanner, setPasswordBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const authStatus = getAuthConfigStatus();

  const handleValidateAndOpenSave = () => {
    const check = validateUserSettings(draft);
    if (!check.valid) {
      setFormError(check.error ?? 'Invalid settings values.');
      addToast({
        title: 'Validation Error',
        description: check.error,
        variant: 'error',
      });
      return;
    }
    setFormError(null);
    setSaveModalOpen(true);
  };

  const confirmSave = async () => {
    setSaving(true);
    const res = await updateSettings(draft);
    setSaving(false);
    setSaveModalOpen(false);
    addToast({
      title: res.savedToDatabase
        ? 'Profile Saved to Supabase'
        : 'Settings Saved Locally',
      description: res.savedToDatabase
        ? 'Profile and preferences synced with public.profiles.'
        : !isAuthenticated
          ? 'Saved locally in browser state (Login is currently disabled).'
          : res.error ??
            'Saved locally. Run 001_contentguard_schema.sql to persist in Supabase profiles table.',
      variant: res.savedToDatabase || !isAuthenticated ? 'success' : 'warning',
    });
  };

  const handlePasswordSubmit = async () => {
    setPasswordBanner(null);
    setUpdatingPassword(true);
    const res = await updatePasswordForSignedInUser({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setUpdatingPassword(false);

    setPasswordBanner({ ok: res.ok, text: res.message });
    addToast({
      title: res.ok ? 'Password Updated' : 'Password Update Failed',
      description: res.message,
      variant: res.ok ? 'success' : 'error',
    });

    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleExportSettings = () => {
    downloadJsonFile('contentguard-workspace-settings.json', draft);
    addToast({
      title: 'Preferences Exported',
      description: 'Downloaded workspace settings JSON file.',
      variant: 'success',
    });
  };

  const handleClearData = () => {
    resetAllLocalPreview();
    setDraft(structuredClone(DEFAULT_USER_SETTINGS));
    setClearModalOpen(false);
    addToast({
      title: 'Local Preview Storage Cleared',
      description: 'Restored default preview profile and policy rules.',
      variant: 'info',
    });
  };

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                {focusSection === 'profile'
                  ? 'User Profile & Preferences'
                  : 'User Settings'}
              </h2>
              <StatusBadge status="PREVIEW MODE" size="md" />
            </div>
            <p className="mt-1 text-sm text-[#64748B]">
              Manage profile identity, moderation preferences, notifications,
              security controls, and local data — prepared for Supabase.
            </p>
          </div>

          <AnimatedButton
            size="sm"
            leftIcon={<Save className="h-4 w-4" />}
            onClick={handleValidateAndOpenSave}
          >
            Save Settings
          </AnimatedButton>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/8 px-4 py-3 text-xs font-semibold text-[#DC2626]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. User Profile */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
            <UserCircle className="h-5 w-5 text-[#2563EB]" />
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                User Profile
              </h3>
              <p className="text-xs text-[#64748B]">
                Editable profile metadata mapped to future Supabase user_profiles
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-name"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={draft.profile.fullName}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: { ...draft.profile, fullName: e.target.value },
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-email"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                value={draft.profile.email}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: { ...draft.profile, email: e.target.value },
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-org"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                Organization
              </label>
              <input
                id="prof-org"
                type="text"
                value={draft.profile.organization}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: {
                      ...draft.profile,
                      organization: e.target.value,
                    },
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-role"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                Workspace Role
              </label>
              <input
                id="prof-role"
                type="text"
                value={draft.profile.role}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: { ...draft.profile, role: e.target.value },
                  })
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>
        </GlassCard>

        {/* 2. Account Preferences & 3. Notification Preferences */}
        <div className="grid gap-6 lg:grid-cols-2">
          <GlassCard>
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
              <Sliders className="h-5 w-5 text-[#7C3AED]" />
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Account Preferences
                </h3>
                <p className="text-xs text-[#64748B]">
                  Scanner defaults and table layout behavior
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pref-lang"
                    className="mb-1 block text-xs font-semibold text-[#0F172A]"
                  >
                    Default Text Scan Language
                  </label>
                  <select
                    id="pref-lang"
                    value={draft.preferences.defaultScanLanguage}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        preferences: {
                          ...draft.preferences,
                          defaultScanLanguage: e.target.value as TextLanguage,
                        },
                      })
                    }
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="Auto Detect">Auto Detect</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Hinglish">Hinglish</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pref-days"
                    className="mb-1 block text-xs font-semibold text-[#0F172A]"
                  >
                    Auto-Archive Days (7–365)
                  </label>
                  <input
                    id="pref-days"
                    type="number"
                    min={7}
                    max={365}
                    value={draft.preferences.autoArchiveDays}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        preferences: {
                          ...draft.preferences,
                          autoArchiveDays: Number(e.target.value),
                        },
                      })
                    }
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm text-[#0F172A]"
                  />
                </div>
              </div>

              <SettingToggle
                label="Strict Mode Alerts"
                description="Highlight borderline Needs Review findings prominently"
                checked={draft.preferences.strictModeAlerts}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    preferences: { ...draft.preferences, strictModeAlerts: v },
                  })
                }
              />

              <SettingToggle
                label="Compact History Tables"
                description="Reduce vertical row padding in Moderation History tables"
                checked={draft.preferences.compactTables}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    preferences: { ...draft.preferences, compactTables: v },
                  })
                }
              />
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
              <Bell className="h-5 w-5 text-[#0891B2]" />
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Notification Preferences
                </h3>
                <p className="text-xs text-[#64748B]">
                  Choose which moderation events trigger alerts
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <SettingToggle
                label="Blocked Content Alerts"
                description="Notify when automated policy rules block content"
                checked={draft.notifications.blockedContentEmail}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      blockedContentEmail: v,
                    },
                  })
                }
              />
              <SettingToggle
                label="Needs Review Queue Digest"
                description="Summarize pending items awaiting human verification"
                checked={draft.notifications.needsReviewDigest}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      needsReviewDigest: v,
                    },
                  })
                }
              />
              <SettingToggle
                label="Policy Change Alerts"
                description="Record alerts whenever moderation thresholds change"
                checked={draft.notifications.policyChangeAlerts}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      policyChangeAlerts: v,
                    },
                  })
                }
              />
            </div>
          </GlassCard>
        </div>

        {/* 4. Security Settings & 5. Password Management */}
        <div className="grid gap-6 lg:grid-cols-2">
          <GlassCard>
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
              <Lock className="h-5 w-5 text-[#16A34A]" />
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Security Settings
                </h3>
                <p className="text-xs text-[#64748B]">
                  Access governance &amp; session policy preferences
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <SettingToggle
                label="Require Multi-Factor Auth (MFA)"
                description="Enforce 2FA when Supabase Auth is connected"
                checked={draft.security.twoFactorRequired}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    security: { ...draft.security, twoFactorRequired: v },
                  })
                }
              />
              <SettingToggle
                label="Audit Logging"
                description="Log policy edits and report exports to audit stream"
                checked={draft.security.auditLoggingEnabled}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    security: { ...draft.security, auditLoggingEnabled: v },
                  })
                }
              />
              <div>
                <label
                  htmlFor="sec-timeout"
                  className="mb-1 block text-xs font-semibold text-[#0F172A]"
                >
                  Session Timeout (minutes)
                </label>
                <select
                  id="sec-timeout"
                  value={draft.security.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      security: {
                        ...draft.security,
                        sessionTimeoutMinutes: Number(e.target.value),
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A]"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={120}>2 hours</option>
                  <option value={480}>8 hours</option>
                </select>
              </div>
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#2563EB]" />
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Password Management
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Prepared for Supabase Auth password updates
                  </p>
                </div>
              </div>
              <StatusBadge
                status={authStatus.configured ? 'CONNECTED' : 'NOT CONNECTED'}
                size="sm"
              />
            </div>

            <div className="space-y-3">
              {passwordBanner && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    passwordBanner.ok
                      ? 'border-[#16A34A]/30 bg-[#16A34A]/8 text-[#166534]'
                      : 'border-[#DC2626]/25 bg-[#DC2626]/8 text-[#991B1B]'
                  }`}
                >
                  {passwordBanner.text}
                </div>
              )}

              <PasswordField
                id="set-curr-pass"
                label="Current Password"
                value={currentPassword}
                onChange={setCurrentPassword}
              />
              <PasswordField
                id="set-new-pass"
                label="New Password"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                showStrength
              />
              <PasswordField
                id="set-conf-pass"
                label="Confirm New Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
              />

              <AnimatedButton
                variant="outline"
                size="sm"
                loading={updatingPassword}
                onClick={handlePasswordSubmit}
              >
                Update Password
              </AnimatedButton>
            </div>
          </GlassCard>
        </div>

        {/* 6. Data Management */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
            <Database className="h-5 w-5 text-[#7C3AED]" />
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Data Management
              </h3>
              <p className="text-xs text-[#64748B]">
                Export workspace configuration or reset local browser preview
                storage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-xs leading-relaxed text-[#64748B]">
              Local UI policy and profile drafts are stored in browser{' '}
              <code className="font-mono">localStorage</code> until connected to
              your Supabase PostgreSQL tables.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <AnimatedButton
                variant="outline"
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleExportSettings}
              >
                Export Settings JSON
              </AnimatedButton>
              <AnimatedButton
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => setClearModalOpen(true)}
              >
                Reset Local Preview Data
              </AnimatedButton>
            </div>
          </div>
        </GlassCard>

        {/* Save Modal */}
        <Modal
          open={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          title="Save Workspace Settings?"
          description="Persist profile, notification, and security preferences locally."
          footer={
            <>
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => setSaveModalOpen(false)}
              >
                Cancel
              </AnimatedButton>
              <AnimatedButton size="sm" loading={saving} onClick={confirmSave}>
                Confirm Save
              </AnimatedButton>
            </>
          }
        >
          <p className="text-sm text-[#475569]">
            Changes for{' '}
            <strong className="text-[#0F172A]">{draft.profile.fullName}</strong>{' '}
            will be saved to browser preview state and prepared for Supabase
            synchronization.
          </p>
        </Modal>

        {/* Clear Local Data Modal */}
        <Modal
          open={clearModalOpen}
          onClose={() => setClearModalOpen(false)}
          title="Reset Local Preview Data?"
          description="This clears locally stored policy edits and settings preferences."
          footer={
            <>
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => setClearModalOpen(false)}
              >
                Cancel
              </AnimatedButton>
              <AnimatedButton
                variant="danger"
                size="sm"
                onClick={handleClearData}
              >
                Clear &amp; Reset
              </AnimatedButton>
            </>
          }
        >
          <p className="text-sm text-[#475569]">
            All customized local UI settings and moderation policy drafts will
            revert to initial defaults.
          </p>
        </Modal>
      </PageTransition>
    </DashboardLayout>
  );
}
