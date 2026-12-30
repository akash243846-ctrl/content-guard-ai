import { supabase } from '../lib/supabaseClient';
import type { PolicyAction, PolicyCategoryKey, PolicyRule, SeverityLevel } from '../types';

const POLICY_STORAGE_KEY = 'contentguard_local_policy_preview_v1';

export const DEFAULT_POLICY_RULES: PolicyRule[] = [
  {
    id: 'pol-nudity',
    category: 'Nudity',
    description:
      'Detects exposed intimate imagery and non-contextual nudity across visual media.',
    enabled: true,
    severity: 'High',
    confidenceThreshold: 80,
    recommendedAction: 'Block',
  },
  {
    id: 'pol-sexual',
    category: 'Sexual Content',
    description:
      'Flags sexually explicit depictions, adult solicitation, and suggestive media.',
    enabled: true,
    severity: 'Critical',
    confidenceThreshold: 75,
    recommendedAction: 'Block',
  },
  {
    id: 'pol-hate',
    category: 'Hate Speech',
    description:
      'Identifies slurs, dehumanizing language, and hostility targeting protected attributes.',
    enabled: true,
    severity: 'Critical',
    confidenceThreshold: 72,
    recommendedAction: 'Block',
  },
  {
    id: 'pol-harassment',
    category: 'Harassment',
    description:
      'Monitors targeted bullying, dogpiling, and repeated unwanted intimidation.',
    enabled: true,
    severity: 'High',
    confidenceThreshold: 70,
    recommendedAction: 'Needs Review',
  },
  {
    id: 'pol-abusive',
    category: 'Abusive Language',
    description:
      'Detects severe profanity and abusive insults across English, Hindi, and Hinglish.',
    enabled: true,
    severity: 'Medium',
    confidenceThreshold: 65,
    recommendedAction: 'Needs Review',
  },
  {
    id: 'pol-threats',
    category: 'Threats',
    description:
      'Flags explicit or implied threats of physical harm, extortion, or violence.',
    enabled: true,
    severity: 'Critical',
    confidenceThreshold: 70,
    recommendedAction: 'Block',
  },
  {
    id: 'pol-harmful',
    category: 'Harmful Content',
    description:
      'Detects self-harm encouragement, dangerous instructions, and graphic violence.',
    enabled: true,
    severity: 'Critical',
    confidenceThreshold: 75,
    recommendedAction: 'Block',
  },
];

interface RawRuleRow {
  id: string;
  category: PolicyCategoryKey;
  description: string;
  enabled: boolean;
  severity: Exclude<SeverityLevel, 'None'>;
  confidence_threshold: number;
  recommended_action: PolicyAction;
}

export function loadLocalPolicies(): PolicyRule[] {
  try {
    const raw = localStorage.getItem(POLICY_STORAGE_KEY);
    if (!raw) return DEFAULT_POLICY_RULES.map((r) => ({ ...r }));
    const parsed = JSON.parse(raw) as PolicyRule[];
    if (!Array.isArray(parsed) || parsed.length !== DEFAULT_POLICY_RULES.length) {
      return DEFAULT_POLICY_RULES.map((r) => ({ ...r }));
    }
    return parsed;
  } catch {
    return DEFAULT_POLICY_RULES.map((r) => ({ ...r }));
  }
}

export function validatePolicies(rules: PolicyRule[]): {
  valid: boolean;
  error?: string;
} {
  const enabledCount = rules.filter((r) => r.enabled).length;
  if (enabledCount === 0) {
    return {
      valid: false,
      error: 'At least one moderation policy category must remain enabled.',
    };
  }
  for (const rule of rules) {
    if (rule.confidenceThreshold < 50 || rule.confidenceThreshold > 99) {
      return {
        valid: false,
        error: `${rule.category} threshold must stay between 50% and 99%.`,
      };
    }
  }
  return { valid: true };
}

export function savePoliciesToLocalState(rules: PolicyRule[]): {
  savedLocally: boolean;
  databaseConnected: boolean;
} {
  localStorage.setItem(POLICY_STORAGE_KEY, JSON.stringify(rules));
  return {
    savedLocally: true,
    databaseConnected: false,
  };
}

export function resetPoliciesToDefault(): PolicyRule[] {
  localStorage.removeItem(POLICY_STORAGE_KEY);
  return DEFAULT_POLICY_RULES.map((r) => ({ ...r }));
}

export async function fetchUserPoliciesFromSupabase(userId: string): Promise<{
  schemaReady: boolean;
  rules: PolicyRule[];
  error?: string;
}> {
  if (!supabase || !userId) {
    return { schemaReady: false, rules: loadLocalPolicies() };
  }

  const { data, error } = await supabase
    .from('moderation_rules')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    const msg = error.message.toLowerCase();
    const missing =
      error.code === '42P01' ||
      error.code === 'PGRST205' ||
      msg.includes('could not find the table');
    return {
      schemaReady: !missing,
      rules: loadLocalPolicies(),
      error: error.message,
    };
  }

  if (!data || data.length === 0) {
    // Seed default rules for newly signed up user
    const seedPayload = DEFAULT_POLICY_RULES.map((r) => ({
      user_id: userId,
      category: r.category,
      description: r.description,
      enabled: r.enabled,
      severity: r.severity,
      confidence_threshold: r.confidenceThreshold,
      recommended_action: r.recommendedAction,
    }));

    const { data: inserted, error: seedError } = await supabase
      .from('moderation_rules')
      .upsert(seedPayload, { onConflict: 'user_id,category' })
      .select();

    if (seedError || !inserted) {
      return { schemaReady: true, rules: loadLocalPolicies() };
    }

    const mapped = (inserted as RawRuleRow[]).map((row) => ({
      id: row.id,
      category: row.category,
      description: row.description,
      enabled: row.enabled,
      severity: row.severity,
      confidenceThreshold: row.confidence_threshold,
      recommendedAction: row.recommended_action,
    }));

    return { schemaReady: true, rules: mapped };
  }

  const rulesByOrder = DEFAULT_POLICY_RULES.map((def) => {
    const match = (data as RawRuleRow[]).find((r) => r.category === def.category);
    if (!match) return { ...def };
    return {
      id: match.id,
      category: match.category,
      description: match.description || def.description,
      enabled: match.enabled,
      severity: match.severity,
      confidenceThreshold: match.confidence_threshold,
      recommendedAction: match.recommended_action,
    };
  });

  savePoliciesToLocalState(rulesByOrder);
  return { schemaReady: true, rules: rulesByOrder };
}

export async function saveUserPoliciesToSupabase(
  userId: string,
  rules: PolicyRule[]
): Promise<{
  ok: boolean;
  savedToDatabase: boolean;
  error?: string;
}> {
  savePoliciesToLocalState(rules);

  if (!supabase || !userId) {
    return { ok: true, savedToDatabase: false };
  }

  const payload = rules.map((r) => ({
    user_id: userId,
    category: r.category,
    description: r.description,
    enabled: r.enabled,
    severity: r.severity,
    confidence_threshold: r.confidenceThreshold,
    recommended_action: r.recommendedAction,
  }));

  const { error } = await supabase
    .from('moderation_rules')
    .upsert(payload, { onConflict: 'user_id,category' });

  if (error) {
    return {
      ok: false,
      savedToDatabase: false,
      error: error.message,
    };
  }

  return { ok: true, savedToDatabase: true };
}
