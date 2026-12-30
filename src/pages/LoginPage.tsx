import { AlertCircle, Mail } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { PageTransition } from '../components/PageTransition';
import { PasswordField } from '../components/PasswordField';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { AuthLayout } from '../layouts/AuthLayout';
import { signInWithEmail } from '../services/authService';
import { isValidEmail } from '../utils/formatters';

export function LoginPage() {
  const { addToast } = useAppContext();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: string } | null)?.from ?? '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [serverBanner, setServerBanner] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, navigate, fromPath]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerBanner(null);

    const errors: { email?: string; password?: string } = {};
    if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    const res = await signInWithEmail(email, password);
    setLoading(false);

    if (res.ok) {
      addToast({
        title: 'Welcome back',
        description: 'Authenticated via Supabase Auth.',
        variant: 'success',
      });
      navigate(fromPath, { replace: true });
      return;
    }

    setServerBanner(res.message);
    addToast({
      title:
        res.code === 'EMAIL_CONFIRMATION_REQUIRED'
          ? 'Email Verification Required'
          : 'Sign In Failed',
      description: res.message,
      variant: res.code === 'EMAIL_CONFIRMATION_REQUIRED' ? 'warning' : 'error',
    });
  };

  return (
    <PageTransition>
      <AuthLayout
        title="Sign in to ContentGuard AI"
        subtitle="Authenticate with your Supabase workspace credentials."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverBanner && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/8 p-3.5 text-xs leading-relaxed text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{serverBanner}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:ring-3 focus:outline-none ${
                  fieldErrors.email
                    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                    : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
          />

          <div className="flex items-center justify-between text-xs">
            <Link
              to="/forgot-password"
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              to="/reset-password"
              className="text-[#64748B] hover:text-[#0F172A] hover:underline"
            >
              Update recovery password
            </Link>
          </div>

          <AnimatedButton type="submit" fullWidth loading={loading} size="lg">
            Sign In
          </AnimatedButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#64748B]">
          New to ContentGuard AI?{' '}
          <Link
            to="/signup"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </AuthLayout>
    </PageTransition>
  );
}
