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
import { StudioHeroScene } from '../components/StudioHeroScene';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { updatePasswordForSignedInUser } from '../services/authService';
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
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[#EDE3D5]/12 bg-[#171513] p-3.5">
      <div>
        <p className="text-xs font-bold text-[#EDE3D5] sm:text-sm">{label}</p>
        <p className="mt-0.5 text-xs text-[#C8B9A6]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#D2AA77]' : 'bg-[#2B2621]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-[#171513] shadow transition-transform ${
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

  // Password management state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordBanner, setPasswordBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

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
        ? 'Profile Updated'
        : 'Preferences Updated Locally',
      description: res.savedToDatabase
        ? 'Your profile and workspace display preferences have been saved.'
        : !isAuthenticated
          ? 'Saved in browser session state.'
          : res.error ?? 'Saved locally.',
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
    downloadJsonFile('contentguard-profile-preferences.json', draft);
    addToast({
      title: 'Preferences Exported',
      description: 'Downloaded your workspace preferences JSON file.',
      variant: 'success',
    });
  };

  const handleClearData = () => {
    resetAllLocalPreview();
    setDraft(structuredClone(DEFAULT_USER_SETTINGS));
    setClearModalOpen(false);
    addToast({
      title: 'Preferences Reset',
      description: 'Restored default display preferences.',
      variant: 'info',
    });
  };

  return (
    <DashboardLayout>
      <PageTransition>
        <StudioHeroScene
          photoSrc="/photos/repair-studio.jpg"
          sceneWord="CONTROL"
          eyebrow="Identity & Studio Preferences"
          title={
            focusSection === 'profile'
              ? 'User Profile & Preferences'
              : 'Account Settings'
          }
          subtitle="Manage your profile identity, scanner language defaults, notifications, and security settings."
          iconSrc="/photos/icon-profile.png"
          badge={
            <StatusBadge
              status={isAuthenticated ? 'CONNECTED' : 'PREVIEW MODE'}
              size="md"
            />
          }
          compact
          actions={
            <AnimatedButton
              variant="lowkey"
              size="sm"
              leftIcon={<Save className="h-4 w-4" />}
              onClick={handleValidateAndOpenSave}
            >
              Save Settings
            </AnimatedButton>
          }
        />

        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">

        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/12 px-4 py-3 text-xs font-semibold text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. User Profile */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#EDE3D5]/10 pb-3">
            <UserCircle className="h-5 w-5 text-[#D2AA77]" />
            <div>
              <h3 className="text-base font-bold text-[#EDE3D5]">
                User Profile
              </h3>
              <p className="text-xs text-[#C8B9A6]">
                Update your account identity details
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-name"
                className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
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
                className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3.5 text-sm text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-email"
                className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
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
                className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3.5 text-sm text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-org"
                className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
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
                className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3.5 text-sm text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-role"
                className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
              >
                Role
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
                className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3.5 text-sm text-[#EDE3D5] focus:border-[#D2AA77] focus:outline-none"
              />
            </div>
          </div>
        </GlassCard>

        {/* 2. Display Preferences & 3. Notification Preferences */}
        <div className="grid gap-6 lg:grid-cols-2">
          <GlassCard>
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#EDE3D5]/10 pb-3">
              <Sliders className="h-5 w-5 text-[#D2AA77]" />
              <div>
                <h3 className="text-base font-bold text-[#EDE3D5]">
                  Display &amp; Scanner Preferences
                </h3>
                <p className="text-xs text-[#C8B9A6]">
                  Default text language and history table layout
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pref-lang"
                    className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
                  >
                    Default Scan Language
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
                    className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3 text-xs font-semibold text-[#EDE3D5]"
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
                    className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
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
                    className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3 text-sm text-[#EDE3D5]"
                  />
                </div>
              </div>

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
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#EDE3D5]/10 pb-3">
              <Bell className="h-5 w-5 text-[#D2AA77]" />
              <div>
                <h3 className="text-base font-bold text-[#EDE3D5]">
                  Notification Preferences
                </h3>
                <p className="text-xs text-[#C8B9A6]">
                  Choose which moderation outcomes trigger alerts
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <SettingToggle
                label="Blocked &amp; Repaired Alerts"
                description="Notify when content is blocked or video repair finishes"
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
                label="Review Activity Digest"
                description="Receive summary updates for flagged submissions"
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
            </div>
          </GlassCard>
        </div>

        {/* 4. Security & Password Management */}
        <div className="grid gap-6 lg:grid-cols-2">
          <GlassCard>
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#EDE3D5]/10 pb-3">
              <Lock className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="text-base font-bold text-[#EDE3D5]">
                  Session Security
                </h3>
                <p className="text-xs text-[#C8B9A6]">
                  Account protection &amp; session idle timeout
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <SettingToggle
                label="Require Multi-Factor Auth (MFA)"
                description="Add an extra verification step on account sign in"
                checked={draft.security.twoFactorRequired}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    security: { ...draft.security, twoFactorRequired: v },
                  })
                }
              />
              <div>
                <label
                  htmlFor="sec-timeout"
                  className="mb-1 block text-xs font-semibold text-[#EDE3D5]"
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
                  className="h-10 w-full rounded-xl border border-[#EDE3D5]/16 bg-[#151311] px-3 text-xs font-semibold text-[#EDE3D5]"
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
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#EDE3D5]/10 pb-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#D2AA77]" />
                <div>
                  <h3 className="text-base font-bold text-[#EDE3D5]">
                    Password Management
                  </h3>
                  <p className="text-xs text-[#C8B9A6]">
                    Update your account password securely
                  </p>
                </div>
              </div>
              <StatusBadge
                status={isAuthenticated ? 'CONNECTED' : 'NOT CONNECTED'}
                size="sm"
              />
            </div>

            <div className="space-y-3">
              {passwordBanner && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    passwordBanner.ok
                      ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300'
                      : 'border-red-500/30 bg-red-500/12 text-red-300'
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

        {/* 5. Workspace Preferences Data */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#EDE3D5]/10 pb-3">
            <Database className="h-5 w-5 text-[#D2AA77]" />
            <div>
              <h3 className="text-base font-bold text-[#EDE3D5]">
                Workspace Preferences Data
              </h3>
              <p className="text-xs text-[#C8B9A6]">
                Export your preferences JSON or restore default display options
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-xl text-xs leading-relaxed text-[#C8B9A6]">
              Manage your saved display preferences and notification options safely.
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
                Reset Preferences
              </AnimatedButton>
            </div>
          </div>
        </GlassCard>

        {/* Save Modal */}
        <Modal
          open={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          title="Save Account Settings?"
          description="Save updated profile details and display preferences."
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
          <p className="text-sm text-[#C8B9A6]">
            Profile and preference changes for{' '}
            <strong className="text-[#EDE3D5]">{draft.profile.fullName}</strong>{' '}
            will be saved to your workspace account.
          </p>
        </Modal>

        {/* Reset Preferences Modal */}
        <Modal
          open={clearModalOpen}
          onClose={() => setClearModalOpen(false)}
          title="Reset Display Preferences?"
          description="Restore default display and notification preferences."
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
                Reset Defaults
              </AnimatedButton>
            </>
          }
        >
          <p className="text-sm text-[#C8B9A6]">
            Your display and notification settings will revert to initial defaults.
          </p>
        </Modal>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
