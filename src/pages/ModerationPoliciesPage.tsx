import { AlertCircle, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatedButton } from '../components/AnimatedButton';
import { GlassCard } from '../components/GlassCard';
import { Modal } from '../components/Modal';
import { PageTransition } from '../components/PageTransition';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  DEFAULT_POLICY_RULES,
  validatePolicies,
} from '../services/policyService';
import type { PolicyAction, PolicyRule, SeverityLevel } from '../types';

const SEVERITIES: Array<Exclude<SeverityLevel, 'None'>> = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

const ACTIONS: PolicyAction[] = ['Approve', 'Block', 'Needs Review'];

export function ModerationPoliciesPage() {
  const { policies, updatePolicies, resetPolicies, addToast } = useAppContext();
  const { isAuthenticated } = useAuth();

  const [draft, setDraft] = useState<PolicyRule[]>(() =>
    policies.map((p) => ({ ...p }))
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(policies.map((p) => ({ ...p })));
  }, [policies]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const updateRule = (id: string, patch: Partial<PolicyRule>) => {
    setDraft((prev) =>
      prev.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule))
    );
    setValidationError(null);
  };

  const handleAttemptSave = () => {
    const check = validatePolicies(draft);
    if (!check.valid) {
      setValidationError(check.error ?? 'Invalid policy configuration.');
      addToast({
        title: 'Policy Validation Error',
        description: check.error,
        variant: 'error',
      });
      return;
    }
    setValidationError(null);
    setSaveModalOpen(true);
  };

  const confirmSave = async () => {
    setSaving(true);
    const res = await updatePolicies(draft);
    setSaving(false);
    setSaveModalOpen(false);
    addToast({
      title: res.savedToDatabase
        ? 'Policies Saved to Supabase'
        : 'Policies Saved Locally',
      description: res.savedToDatabase
        ? 'Updated moderation_rules in Supabase PostgreSQL.'
        : !isAuthenticated
          ? 'Saved locally in browser state (Login is currently disabled).'
          : res.error ??
            'Saved locally. Run 001_contentguard_schema.sql in Supabase SQL Editor to persist rules in PostgreSQL.',
      variant: res.savedToDatabase || !isAuthenticated ? 'success' : 'warning',
    });
  };

  const confirmReset = async () => {
    await resetPolicies();
    setDraft(DEFAULT_POLICY_RULES.map((rule) => ({ ...rule })));
    setResetModalOpen(false);
    setValidationError(null);
    addToast({
      title: 'Policies Reset to Defaults',
      description: 'Restored recommended baseline moderation rules.',
      variant: 'info',
    });
  };

  return (
    <DashboardLayout>
      <PageTransition className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
              Moderation Policy Settings
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Configure category toggles, severity levels, confidence
              thresholds, and automated decision actions. Saved in local UI
              state until database integration is connected.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AnimatedButton
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setResetModalOpen(true)}
            >
              Reset Settings
            </AnimatedButton>
            <AnimatedButton
              size="sm"
              leftIcon={<Save className="h-4 w-4" />}
              onClick={handleAttemptSave}
            >
              Save Changes
            </AnimatedButton>
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/8 px-4 py-3 text-xs font-semibold text-[#DC2626] sm:text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="grid gap-4">
          {draft.map((rule) => (
            <GlassCard key={rule.id} hoverable padding="md">
              <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
                {/* Category & Description + Enable Toggle */}
                <div className="flex items-start justify-between gap-4 lg:col-span-5">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        rule.enabled
                          ? 'bg-[#2563EB]/10 text-[#2563EB]'
                          : 'bg-[#F1F5F9] text-[#94A3B8]'
                      }`}
                    >
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A] sm:text-base">
                        {rule.category}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                        {rule.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle ${rule.category}`}
                    onClick={() =>
                      updateRule(rule.id, { enabled: !rule.enabled })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      rule.enabled ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                        rule.enabled ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Severity */}
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Severity
                  </label>
                  <select
                    disabled={!rule.enabled}
                    value={rule.severity}
                    onChange={(e) =>
                      updateRule(rule.id, {
                        severity: e.target.value as Exclude<
                          SeverityLevel,
                          'None'
                        >,
                      })
                    }
                    className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] disabled:opacity-50"
                  >
                    {SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Confidence Threshold */}
                <div className="lg:col-span-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    <span>Confidence Threshold</span>
                    <span className="font-mono text-xs text-[#2563EB]">
                      {rule.confidenceThreshold}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    disabled={!rule.enabled}
                    value={rule.confidenceThreshold}
                    onChange={(e) =>
                      updateRule(rule.id, {
                        confidenceThreshold: Number(e.target.value),
                      })
                    }
                    aria-label={`${rule.category} confidence threshold`}
                    className="cg-slider w-full disabled:opacity-50"
                  />
                </div>

                {/* Recommended Action */}
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Action
                  </label>
                  <select
                    disabled={!rule.enabled}
                    value={rule.recommendedAction}
                    onChange={(e) =>
                      updateRule(rule.id, {
                        recommendedAction: e.target.value as PolicyAction,
                      })
                    }
                    className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] disabled:opacity-50"
                  >
                    {ACTIONS.map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Save Confirmation Modal */}
        <Modal
          open={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          title="Confirm Policy Update"
          description="Apply changes to your local workspace moderation policies."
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
                Confirm &amp; Save
              </AnimatedButton>
            </>
          }
        >
          <p className="text-sm text-[#475569]">
            You have{' '}
            <strong className="text-[#0F172A]">
              {draft.filter((r) => r.enabled).length} of {draft.length}
            </strong>{' '}
            policy categories enabled. Changes will be saved to local browser
            preview state and prepared for Supabase persistence once connected.
          </p>
        </Modal>

        {/* Reset Confirmation Modal */}
        <Modal
          open={resetModalOpen}
          onClose={() => setResetModalOpen(false)}
          title="Reset Moderation Policies?"
          description="Restore default thresholds, severities, and recommended actions."
          footer={
            <>
              <AnimatedButton
                variant="outline"
                size="sm"
                onClick={() => setResetModalOpen(false)}
              >
                Cancel
              </AnimatedButton>
              <AnimatedButton
                variant="danger"
                size="sm"
                onClick={confirmReset}
              >
                Reset to Defaults
              </AnimatedButton>
            </>
          }
        >
          <p className="text-sm text-[#475569]">
            This will revert all 7 moderation categories back to baseline
            default thresholds.
          </p>
        </Modal>
      </PageTransition>
    </DashboardLayout>
  );
}
