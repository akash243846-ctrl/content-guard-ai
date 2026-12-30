import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { BrandLogo } from '../components/BrandLogo';

interface PublicLayoutProps {
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Security', to: '/#security' },
  { label: 'Documentation', to: '/docs' },
];

export function PublicLayout({ children }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to.startsWith('/#')) {
      const hashId = to.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    if (to === '/' && location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0]/90 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" size="md" />

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.to === '/docs'
                  ? location.pathname === '/docs'
                  : item.to === '/' && location.pathname === '/' && !location.hash;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item.to)}
                  className={`text-sm font-medium transition-colors ${
                    active
                      ? 'text-[#2563EB]'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9]"
            >
              Login
            </Link>
            <AnimatedButton size="sm" onClick={() => navigate('/signup')}>
              Get Started
            </AnimatedButton>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#E2E8F0] bg-white lg:hidden"
            >
              <nav className="space-y-1 px-4 py-4">
                {NAV_LINKS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.to)}
                    className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    {item.label}
                  </button>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-center text-sm font-semibold text-[#0F172A]"
                  >
                    Login
                  </Link>
                  <AnimatedButton
                    fullWidth
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/signup');
                    }}
                  >
                    Get Started
                  </AnimatedButton>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo to="/" showTagline size="md" />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#64748B]">
                Enterprise-grade content moderation interface designed for
                reviewing images, videos, audio streams, and multilingual text
                with configurable safety policies.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#features')}
                    className="hover:text-[#2563EB]"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#how-it-works')}
                    className="hover:text-[#2563EB]"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#security')}
                    className="hover:text-[#2563EB]"
                  >
                    Security Architecture
                  </button>
                </li>
                <li>
                  <Link to="/docs" className="hover:text-[#2563EB]">
                    API Documentation
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Access
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>
                  <Link to="/login" className="hover:text-[#2563EB]">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-[#2563EB]">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-[#2563EB]">
                    Forgot Password
                  </Link>
                </li>
                <li>
                  <Link to="/app" className="font-medium text-[#2563EB] hover:underline">
                    Dashboard Workspace
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B]">
            <p>
              &copy; {new Date().getFullYear()} ContentGuard AI. Intelligent
              Protection for Your Digital World.
            </p>
            <p>
              Frontend Ready for Supabase Auth &amp; Moderation Backend Integration
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
