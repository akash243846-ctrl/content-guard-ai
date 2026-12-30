import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { PageTransition } from '../components/PageTransition';
import { PasswordField } from '../components/PasswordField';
import { useAppContext } from '../hooks/useAppContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { resetPasswordWithToken } from '../services/authService';
import { evaluatePasswordStrength } from '../utils/formatters';

export function ResetPasswordPage() {
  const { addToast } = useAppContext();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const nextErrors: Record<string, string> = {};
    if (evaluatePasswordStrength(password).score < 2) {
      nextErrors.password =
        'Password must be at least 8 characters with mixed character types.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    const res = await resetPasswordWithToken({ password, confirmPassword });
    setLoading(false);

    setBanner({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
    addToast({
      title: res.ok ? 'Password Updated' : 'Reset Failed',
      description: res.message,
      variant: res.ok ? 'success' : 'error',
    });

    if (res.ok) {
      setTimeout(() => navigate('/app'), 900);
    }
  };

  return (
    <PageTransition>
      <AuthLayout
        title="Reset your password"
        subtitle="Set a strong new password after following your Supabase recovery link."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {banner && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                banner.type === 'success'
                  ? 'border-[#16A34A]/30 bg-[#16A34A]/8 text-[#166534]'
                  : 'border-[#DC2626]/25 bg-[#DC2626]/8 text-[#991B1B]'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              )}
              <span>{banner.text}</span>
            </div>
          )}

          <PasswordField
            id="reset-new-password"
            label="New Password"
            value={password}
            onChange={setPassword}
            placeholder="Create a strong password"
            autoComplete="new-password"
            showStrength
            error={errors.password}
          />

          <PasswordField
            id="reset-confirm-password"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Confirm new password"
            autoComplete="new-password"
            error={errors.confirmPassword}
          />

          <AnimatedButton type="submit" fullWidth loading={loading} size="lg">
            Update Password
          </AnimatedButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#64748B]">
          Return to{' '}
          <Link
            to="/login"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Sign In
          </Link>
        </p>
      </AuthLayout>
    </PageTransition>
  );
}
