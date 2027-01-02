import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCircle,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatedButton } from '../components/AnimatedButton';
import { BrandLogo } from '../components/BrandLogo';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';

interface PublicLayoutProps {
  children: ReactNode;
  tone?: 'default' | 'lowkey';
}

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Security', to: '/#security' },
  { label: 'Documentation', to: '/docs' },
];

export function PublicLayout({ children, tone = 'lowkey' }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const { user, isAuthenticated, signOut } = useAuth();
  const { settings, addToast } = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const isLowKey = tone === 'lowkey';

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    settings.profile.fullName ||
    user?.email?.split('@')[0] ||
    'Account';

  const displayEmail = user?.email ?? settings.profile.email;

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePublicSignOut = async () => {
    setProfileMenuOpen(false);
    setMobileOpen(false);
    const res = await signOut();
    addToast({
      title: res.ok ? 'Signed Out' : 'Sign Out Error',
      description: res.ok
        ? 'You have been signed out safely.'
        : (res.error ?? 'Could not sign out.'),
      variant: res.ok ? 'info' : 'error',
    });
  };

  useEffect(() => {
    if (!isLowKey) return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isLowKey]);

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
    <div
      className={`flex min-h-screen flex-col ${
        isLowKey ? 'bg-[#171513] text-[#EDE3D5]' : 'bg-[#E8EEFF] text-[#2B175C]'
      }`}
    >
      <header
        className={
          isLowKey
            ? `fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
                scrolled || mobileOpen
                  ? 'border-b border-[#EDE3D5]/12 bg-[#171513]/92 backdrop-blur-md'
                  : 'bg-gradient-to-b from-[#171513]/85 via-[#171513]/45 to-transparent'
              }`
            : 'sticky top-0 z-40 border-b border-[#2B175C]/12 bg-[#E8EEFF]/85 backdrop-blur-lg'
        }
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" size="md" tone={tone} />

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 lg:flex"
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
                  className={`cg-interactive-btn rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    isLowKey
                      ? active
                        ? 'text-[#EDE3D5] underline decoration-[#D1B37F] decoration-2 underline-offset-8'
                        : 'text-[#EDE3D5]/88 hover:text-[#D1B37F]'
                      : active
                      ? 'bg-[#2B175C]/10 text-[#2B175C]'
                      : 'text-[#53467D] hover:text-[#2B175C]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {isAuthenticated && user ? (
              <>
                <AnimatedButton
                  variant={isLowKey ? 'lowkey' : 'primary'}
                  size="sm"
                  onClick={() => navigate('/app')}
                >
                  Open Studio
                </AnimatedButton>

                <div ref={profileRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((o) => !o)}
                    aria-label="Open account menu"
                    aria-expanded={profileMenuOpen}
                    className={`cg-interactive-btn flex items-center gap-2.5 rounded-full border py-1 pr-3 pl-1.5 transition-colors ${
                      isLowKey
                        ? 'border-[#EDE3D5]/18 bg-[#1E1B18]/85 text-[#EDE3D5] hover:border-[#D2AA77]/50'
                        : 'border-[#2B175C]/15 bg-white text-[#2B175C]'
                    }`}
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D2AA77] text-xs font-extrabold text-[#171513]">
                      {initials || 'CG'}
                    </div>
                    <div className="max-w-32 text-left leading-tight">
                      <p className="truncate text-xs font-bold">{displayName}</p>
                    </div>
                    <ChevronDown
                      className={`h-3.5 w-3.5 opacity-75 transition-transform ${
                        profileMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {profileMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1B1815]/96 p-1.5 text-[#EDE3D5] shadow-2xl shadow-black/65 backdrop-blur-xl"
                      >
                        <div className="border-b border-[#EDE3D5]/10 px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <img
                              src="/photos/icon-profile.png"
                              alt=""
                              aria-hidden="true"
                              className="h-8 w-8 shrink-0 rounded-lg object-contain"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#EDE3D5]">
                                {displayName}
                              </p>
                              <p className="truncate text-[11px] text-[#C8B9A6]">
                                {displayEmail}
                              </p>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/app');
                          }}
                          className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#D2AA77]" />
                          Workspace Overview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/app/profile');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                        >
                          <UserCircle className="h-4 w-4 text-[#D2AA77]" />
                          User Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/app/settings');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                        >
                          <Settings className="h-4 w-4 text-[#D2AA77]" />
                          Account Settings
                        </button>
                        <div className="my-1 border-t border-[#EDE3D5]/10" />
                        <button
                          type="button"
                          onClick={handlePublicSignOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`cg-interactive-btn rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    isLowKey
                      ? 'text-[#EDE3D5] hover:bg-[#EDE3D5]/10'
                      : 'text-[#2B175C] hover:bg-[#2B175C]/8'
                  }`}
                >
                  Login
                </Link>
                <AnimatedButton
                  variant={isLowKey ? 'lowkey' : 'primary'}
                  size="sm"
                  onClick={() => navigate('/signup')}
                >
                  Get Started
                </AnimatedButton>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className={`cg-interactive-btn inline-flex h-10 w-10 items-center justify-center rounded-xl lg:hidden ${
              isLowKey
                ? 'border border-[#EDE3D5]/22 bg-[#1D1812]/88 text-[#EDE3D5]'
                : 'border border-[#2B175C]/15 bg-white text-[#2B175C]'
            }`}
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
              className={`overflow-hidden lg:hidden ${
                isLowKey
                  ? 'border-t border-[#EDE3D5]/12 bg-[#15110C]/98'
                  : 'border-t border-[#E2E8F0] bg-white'
              }`}
            >
              <nav className="space-y-1 px-4 py-4">
                {NAV_LINKS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.to)}
                    className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                      isLowKey
                        ? 'text-[#EDE3D5] hover:bg-[#251F18]'
                        : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <div
                  className={`mt-3 flex flex-col gap-2 border-t pt-3 ${
                    isLowKey ? 'border-[#EDE3D5]/12' : 'border-[#E2E8F0]'
                  }`}
                >
                  {isAuthenticated && user ? (
                    <>
                      <div className="flex items-center gap-3 rounded-xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D2AA77] text-xs font-extrabold text-[#171513]">
                          {initials || 'CG'}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#EDE3D5]">
                            {displayName}
                          </p>
                          <p className="truncate text-[11px] text-[#C8B9A6]">
                            {displayEmail}
                          </p>
                        </div>
                      </div>
                      <AnimatedButton
                        variant={isLowKey ? 'lowkey' : 'primary'}
                        fullWidth
                        onClick={() => {
                          setMobileOpen(false);
                          navigate('/app');
                        }}
                      >
                        Open Studio
                      </AnimatedButton>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          to="/app/profile"
                          onClick={() => setMobileOpen(false)}
                          className="rounded-xl border border-[#EDE3D5]/18 px-3 py-2 text-center text-xs font-semibold text-[#EDE3D5]"
                        >
                          Profile
                        </Link>
                        <button
                          type="button"
                          onClick={handlePublicSignOut}
                          className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400"
                        >
                          Sign Out
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMobileOpen(false)}
                        className={`rounded-xl border px-4 py-2.5 text-center text-sm font-semibold ${
                          isLowKey
                            ? 'border-[#EDE3D5]/22 text-[#EDE3D5]'
                            : 'border-[#E2E8F0] text-[#0F172A]'
                        }`}
                      >
                        Login
                      </Link>
                      <AnimatedButton
                        variant={isLowKey ? 'lowkey' : 'primary'}
                        fullWidth
                        onClick={() => {
                          setMobileOpen(false);
                          navigate('/signup');
                        }}
                      >
                        Get Started
                      </AnimatedButton>
                    </>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer
        className={
          isLowKey
            ? 'border-t border-[#EDE3D5]/10 bg-[#171513]'
            : 'border-t border-[#2B175C]/12 bg-[#E8EEFF]'
        }
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo to="/" showTagline size="md" tone={tone} />
              <p
                className={`mt-4 max-w-md text-sm leading-relaxed ${
                  isLowKey ? 'text-[#C9BCA8]' : 'text-[#53467D]'
                }`}
              >
                Enterprise-grade content moderation platform built for
                reviewing images, videos, extracted audio, and multilingual text
                with automated safety repair.
              </p>
            </div>

            <div>
              <h3
                className={`text-xs font-bold uppercase tracking-wider ${
                  isLowKey ? 'text-[#EDE3D5]' : 'text-[#2B175C]'
                }`}
              >
                Platform
              </h3>
              <ul
                className={`mt-4 space-y-2 text-sm ${
                  isLowKey ? 'text-[#C9BCA8]' : 'text-[#53467D]'
                }`}
              >
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#features')}
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#how-it-works')}
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#security')}
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Security Architecture
                  </button>
                </li>
                <li>
                  <Link
                    to="/docs"
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Platform Guide
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3
                className={`text-xs font-bold uppercase tracking-wider ${
                  isLowKey ? 'text-[#EDE3D5]' : 'text-[#2B175C]'
                }`}
              >
                Access
              </h3>
              <ul
                className={`mt-4 space-y-2 text-sm ${
                  isLowKey ? 'text-[#C9BCA8]' : 'text-[#53467D]'
                }`}
              >
                <li>
                  <Link
                    to="/login"
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Link
                    to="/signup"
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link
                    to="/forgot-password"
                    className={isLowKey ? 'hover:text-[#D1B37F]' : 'hover:text-[#FF6B2C]'}
                  >
                    Forgot Password
                  </Link>
                </li>
                <li>
                  <Link
                    to="/app"
                    className={`font-bold hover:underline ${
                      isLowKey ? 'text-[#D1B37F]' : 'text-[#FF6B2C]'
                    }`}
                  >
                    Dashboard Workspace
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div
            className={`mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-xs ${
              isLowKey
                ? 'border-[#EDE3D5]/10 text-[#C9BCA8]'
                : 'border-[#2B175C]/12 text-[#53467D]'
            }`}
          >
            <p>
              &copy; {new Date().getFullYear()} ContentGuard AI. Intelligent
              Protection for Your Digital World.
            </p>
            <p>
              AI Media Moderation &amp; Automated Video Repair Console
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
