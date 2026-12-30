import { AlertCircle, CheckCircle2, Mail, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { PageTransition } from '../components/PageTransition';
import { PasswordField } from '../components/PasswordField';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { AuthLayout } from '../layouts/AuthLayout';
import { signUpWithEmail } from '../services/authService';
import { evaluatePasswordStrength, isValidEmail } from '../utils/formatters';

export function SignupPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (evaluatePasswordStrength(password).score < 2) {
      nextErrors.password =
        'Password must be 8+ characters with mixed character types.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    const res = await signUpWithEmail({
      fullName,
      email,
      password,
      confirmPassword,
    });
    setLoading(false);

    if (res.ok) {
      if (res.requiresEmailConfirmation) {
        setBanner({ type: 'success', text: res.message });
        addToast({
          title: 'Confirm Your Email',
          description: res.message,
          variant: 'success',
        });
      } else {
        addToast({
          title: 'Account Created',
          description: 'Signed in to ContentGuard AI.',
          variant: 'success',
        });
        navigate('/app', { replace: true });
      }
      return;
    }

    setBanner({ type: 'error', text: res.message });
    addToast({
      title: 'Signup Error',
      description: res.message,
      variant: 'error',
    });
  };

  return (
    <PageTransition>
      <AuthLayout
        title="Create your account"
        subtitle="Register your ContentGuard AI workspace account with Supabase Auth."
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

          <div>
            <label
              htmlFor="signup-name"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
                autoComplete="name"
                className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:ring-3 focus:outline-none ${
                  errors.fullName
                    ? 'border-[#DC2626] focus:ring-[#DC2626]/15'
                    : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                }`}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:ring-3 focus:outline-none ${
                  errors.email
                    ? 'border-[#DC2626] focus:ring-[#DC2626]/15'
                    : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">
                {errors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="signup-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            showStrength
            error={errors.password}
          />

          <PasswordField
            id="signup-confirm"
            label="Confirm Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter password"
            autoComplete="new-password"
            error={errors.confirmPassword}
          />

          <AnimatedButton type="submit" fullWidth loading={loading} size="lg">
            Create Account
          </AnimatedButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#64748B]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </AuthLayout>
    </PageTransition>
  );
}
