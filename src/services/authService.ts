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

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthServiceResult> {
  if (!isValidEmail(email)) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Please enter a valid work or personal email address.',
    };
  }
  if (!password || password.length < 8) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Password must be at least 8 characters.',
    };
  }

  if (!supabase) {
    return {
      ok: false,
      configured: false,
      code: 'AUTH_NOT_CONFIGURED',
      message:
        'Supabase configuration is missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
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
}

export async function signUpWithEmail(params: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthServiceResult> {
  const { fullName, email, password, confirmPassword } = params;

  if (fullName.trim().length < 2) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Please enter your full name (at least 2 characters).',
    };
  }
  if (!isValidEmail(email)) {
    return {
      ok: false,
      configured: getAuthConfigStatus().configured,
      code: 'VALIDATION_ERROR',
      message: 'Please enter a valid email address.',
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
        'Supabase configuration is missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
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
        'Account created! Check your inbox for the Supabase confirmation link before signing in.',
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
  if (!isValidEmail(email)) {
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
      message: 'Supabase configuration is missing.',
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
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
      message: 'Supabase configuration is missing.',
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
      message: 'Supabase is not configured.',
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
    message: 'Password updated securely via Supabase Auth.',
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
