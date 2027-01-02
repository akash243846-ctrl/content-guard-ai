import {
  getSupabaseConfigSummary,
  supabase,
} from '../lib/supabaseClient';
import type { AuthServiceResult } from '../types';
import { evaluatePasswordStrength, isValidEmail } from '../utils/formatters';

export interface AuthConfigStatus {
  configured: boolean;
  provider: 'Supabase Auth';
  missingEnvVars: string[];
}

export function getAuthConfigStatus(): AuthConfigStatus {
  const summary = getSupabaseConfigSummary();
  return {
    configured: summary.configured,
    provider: 'Supabase Auth',
    missingEnvVars: summary.missingEnvVars,
  };
}

const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gamil.con': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'hotmal.com': 'hotmail.com',
};

export function suggestCorrectedEmail(email: string): string | null {
  const cleaned = email.trim().toLowerCase();
  const atIdx = cleaned.lastIndexOf('@');
  if (atIdx <= 0) return null;
  const local = cleaned.slice(0, atIdx);
  const domain = cleaned.slice(atIdx + 1);
  const replacement = EMAIL_DOMAIN_TYPOS[domain];
  return replacement ? `${local}@${replacement}` : null;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthServiceResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message:
        'Enter your full registered email address (for example: name@gmail.com), not just a username.',
    };
  }
  if (!password || password.length < 6) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Password must be at least 6 characters.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message:
        'Authentication service is currently unavailable. Please try again later.',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('email not confirmed')) {
        return {
          ok: false,
          configured: true,
          code: 'EMAIL_CONFIRMATION_REQUIRED',
          requiresEmailConfirmation: true,
          message:
            'Your email is not verified yet. Please open the confirmation link sent to your inbox.',
        };
      }
      if (lower.includes('invalid login credentials')) {
        const suggestion = suggestCorrectedEmail(normalizedEmail);
        return {
          ok: false,
          configured: true,
          code: 'AUTH_ERROR',
          message: suggestion
            ? `Invalid login credentials. Double-check both your domain spelling (for example "${suggestion}" vs "@gamil.com") and password, or use Forgot password below.`
            : 'Invalid login credentials. Double-check the exact email spelling (for example @gmail.com vs @gamil.com) and password, or use Forgot password / Create an account.',
        };
      }
      return {
        ok: false,
        configured: true,
        code: 'AUTH_ERROR',
        message: error.message,
      };
    }

    if (!data.session) {
      return {
        ok: false,
        configured: true,
        code: 'EMAIL_CONFIRMATION_REQUIRED',
        requiresEmailConfirmation: true,
        message: 'Please verify your email address before signing in.',
      };
    }

    return {
      ok: true,
      configured: true,
      code: 'SUCCESS',
      message: 'Signed in successfully.',
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to reach authentication service. Check your internet connection and try again.',
    };
  }
}

export async function signUpWithEmail(params: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthServiceResult> {
  const { fullName, email, password, confirmPassword } = params;

  const normalizedEmail = email.trim().toLowerCase();

  if (fullName.trim().length < 2) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Please enter your full name (at least 2 characters).',
    };
  }
  if (!isValidEmail(normalizedEmail)) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Please enter a valid email address.',
    };
  }
  const typoSuggestion = suggestCorrectedEmail(normalizedEmail);
  if (typoSuggestion) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: `Please check your email spelling — did you mean "${typoSuggestion}"?`,
    };
  }
  const strength = evaluatePasswordStrength(password);
  if (strength.score < 2) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message:
        'Please choose a stronger password (8+ characters with mixed case, numbers, or symbols).',
    };
  }
  if (password !== confirmPassword) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Password and confirmation password do not match.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message:
        'Authentication service is currently unavailable. Please try again later.',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: error.message,
    };
  }

  if (data.user && !data.session) {
    return {
      ok: true,
      configured: true,
      requiresEmailConfirmation: true,
      code: 'EMAIL_CONFIRMATION_REQUIRED',
      message:
        'Account created! Check your inbox for your email confirmation link before signing in.',
    };
  }

  return {
    ok: true,
    configured: true,
    code: 'SUCCESS',
    message: 'Account created and authenticated successfully.',
  };
}

export async function requestPasswordReset(
  email: string
): Promise<AuthServiceResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Enter a valid email address to request a recovery link.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message: 'Authentication service is currently unavailable.',
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: error.message,
    };
  }

  return {
    ok: true,
    configured: true,
    code: 'SUCCESS',
    message:
      'Password reset link dispatched! Check your email inbox and open the link to set a new password.',
  };
}

export async function resetPasswordWithToken(params: {
  password: string;
  confirmPassword: string;
}): Promise<AuthServiceResult> {
  const { password, confirmPassword } = params;
  const strength = evaluatePasswordStrength(password);
  if (strength.score < 2) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'New password must meet at least Fair strength (8+ characters).',
    };
  }
  if (password !== confirmPassword) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'New password and confirmation do not match.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message: 'Authentication service is currently unavailable.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message:
        'No active recovery session found. Please open the reset link from your email inbox.',
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: error.message,
    };
  }

  return {
    ok: true,
    configured: true,
    code: 'SUCCESS',
    message: 'Your password has been updated successfully.',
  };
}

export async function updatePasswordForSignedInUser(params: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<AuthServiceResult> {
  const { currentPassword, newPassword, confirmPassword } = params;

  if (!currentPassword) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Enter your current password to confirm identity.',
    };
  }
  if (evaluatePasswordStrength(newPassword).score < 2) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message:
        'New password must meet at least Fair strength (8+ characters).',
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'New password and confirmation do not match.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message: 'Authentication service is unavailable.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: 'You must be signed in to update your password.',
    };
  }

  // Re-verify current password before updating
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyErr) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: 'Current password is incorrect.',
    };
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateErr) {
    return {
      ok: false,
      configured: true,
      code: 'AUTH_ERROR',
      message: updateErr.message,
    };
  }

  return {
    ok: true,
    configured: true,
    code: 'SUCCESS',
    message: 'Password updated securely.',
  };
}

export async function signOutUser(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
