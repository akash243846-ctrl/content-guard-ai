import { motion } from 'framer-motion';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { ShieldHeroIllustration } from '../components/ShieldHeroIllustration';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-mesh-light">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-50" />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-7xl lg:grid-cols-12">
        {/* Left Animated Illustration Panel */}
        <aside className="hidden flex-col justify-between p-10 lg:col-span-6 lg:flex">
          <div className="flex items-center justify-between">
            <BrandLogo to="/" showTagline size="md" />
          </div>

          <div className="my-auto py-6">
            <ShieldHeroIllustration />
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white/80 p-5 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                <ShieldCheck className="h-4 w-4" />
                <span>Supabase Auth Connected</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Sign in or create an account to persist your session, store
                uploads in private user-scoped buckets, and access protected
                moderation routes.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#64748B]">
            ContentGuard AI &bull; Intelligent Protection for Your Digital World.
          </p>
        </aside>

        {/* Right Glass Form Panel */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:px-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
              <div className="lg:hidden">
                <BrandLogo to="/" size="sm" />
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="glass-card-elevated rounded-3xl p-6 sm:p-8"
            >
              <h1 className="text-2xl font-extrabold text-[#0F172A]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[#64748B]">{subtitle}</p>

              <div className="mt-6">{children}</div>
            </motion.div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white/85 px-4 py-3 text-xs text-[#64748B]">
              <Lock className="h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>
                Dashboard routes are protected by Supabase session security and
                Row Level Security.
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
