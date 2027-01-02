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
    if (!email.trim()) {
      errors.email = 'Please enter your registered email address.';
    } else if (!email.includes('@')) {
      errors.email =
        'Enter your full registered email address (e.g. name@gmail.com), not just a username.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    let res;
    try {
      res = await signInWithEmail(email, password);
    } finally {
      setLoading(false);
    }

    if (res.ok) {
      addToast({
        title: 'Welcome back',
        description: 'Signed in to your workspace.',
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

  const hasEdgeSpaces = password.length > 0 && password !== password.trim();

  return (
    <PageTransition>
      <AuthLayout
        title="Sign in to ContentGuard AI"
        subtitle="Access your private content inspection and repair workspace."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverBanner && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/12 p-3.5 text-xs leading-relaxed text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{serverBanner}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-[#EDE3D5]"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C8B9A6]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                autoComplete="email"
                className={`h-11 w-full rounded-xl border bg-[#151311] pr-4 pl-10 text-sm text-[#EDE3D5] placeholder:text-[#9C8E7D] focus:ring-2 focus:outline-none ${
                  fieldErrors.email
                    ? 'border-red-500/60 focus:border-red-400 focus:ring-red-500/20'
                    : 'border-[#EDE3D5]/16 focus:border-[#D2AA77] focus:ring-[#D2AA77]/20'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-400">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <PasswordField
              id="login-password"
              label="Password"
              value={password}
              onChange={setPassword}
              error={fieldErrors.password}
            />
            {hasEdgeSpaces && (
              <p className="mt-1 text-[11px] font-medium text-[#D2AA77]">
                Note: Your password currently contains leading or trailing spaces.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link
              to="/forgot-password"
              className="font-semibold text-[#D2AA77] hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              to="/reset-password"
              className="text-[#C8B9A6] hover:text-[#EDE3D5] hover:underline"
            >
              Update recovery password
            </Link>
          </div>

          <AnimatedButton type="submit" fullWidth loading={loading} size="lg">
            Sign In
          </AnimatedButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#C8B9A6]">
          New to ContentGuard AI?{' '}
          <Link
            to="/signup"
            className="font-semibold text-[#D2AA77] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </AuthLayout>
    </PageTransition>
  );
}
