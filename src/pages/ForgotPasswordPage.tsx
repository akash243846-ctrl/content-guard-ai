import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { PageTransition } from '../components/PageTransition';
import { useAppContext } from '../hooks/useAppContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { requestPasswordReset } from '../services/authService';
import { isValidEmail } from '../utils/formatters';

export function ForgotPasswordPage() {
  const { addToast } = useAppContext();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);

    setLoading(true);
    const res = await requestPasswordReset(email);
    setLoading(false);

    setBanner({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
    addToast({
      title: res.ok ? 'Recovery Email Sent' : 'Recovery Request Failed',
      description: res.message,
      variant: res.ok ? 'success' : 'error',
    });
  };

  return (
    <PageTransition>
      <AuthLayout
        title="Forgot your password?"
        subtitle="Enter your registered email to receive a Supabase password recovery link."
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
              htmlFor="forgot-email"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                className={`h-11 w-full rounded-xl border bg-white pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:ring-3 focus:outline-none ${
                  error
                    ? 'border-[#DC2626] focus:ring-[#DC2626]/15'
                    : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                }`}
              />
            </div>
            {error && (
              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}
          </div>

          <AnimatedButton type="submit" fullWidth loading={loading} size="lg">
            Send Recovery Link
          </AnimatedButton>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-[#64748B]">
          <Link
            to="/login"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            Back to Sign In
          </Link>
          <Link to="/reset-password" className="hover:underline">
            Reset Password Screen &rarr;
          </Link>
        </div>
      </AuthLayout>
    </PageTransition>
  );
}
