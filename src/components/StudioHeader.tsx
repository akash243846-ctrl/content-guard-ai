import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  UserCircle,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { BrandLogo } from './BrandLogo';
import { StatusBadge } from './StatusBadge';

const STUDIO_NAV_LINKS = [
  { label: 'Studio', to: '/app', iconSrc: '/photos/icon-approved.png', end: true },
  { label: 'Scanner', to: '/app/scanner', iconSrc: '/photos/icon-image.png' },
  { label: 'History', to: '/app/history', iconSrc: '/photos/icon-vault.png' },
  { label: 'Analytics', to: '/app/analytics', iconSrc: '/photos/icon-analytics.png' },
  { label: 'Settings', to: '/app/settings', iconSrc: '/photos/icon-profile.png' },
];

const QUICK_NAV_ITEMS = [
  { label: 'Overview Studio', to: '/app' },
  { label: 'Scan Image, Video, Audio, or Text', to: '/app/scanner' },
  { label: 'Browse Moderation History Vault', to: '/app/history' },
  { label: 'Reports & Analytics', to: '/app/analytics' },
  { label: 'User Profile & Account Settings', to: '/app/settings' },
  { label: 'Help & Support Guide', to: '/app/help' },
];

export function StudioHeader() {
  const {
    mobileMenuOpen,
    setMobileMenuOpen,
    settings,
    records,
    schemaReady,
    addToast,
  } = useAppContext();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const navMatches = QUICK_NAV_ITEMS.filter((i) =>
      i.label.toLowerCase().includes(q)
    ).map((i) => ({ type: 'page' as const, label: i.label, to: i.to }));

    const recordMatches = records
      .filter(
        (r) =>
          r.contentName.toLowerCase().includes(q) ||
          r.primaryCategory.toLowerCase().includes(q) ||
          r.decision.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((r) => ({
        type: 'record' as const,
        label: `${r.contentName} (${r.decision})`,
        to: `/app/reports/${r.id}`,
      }));

    return [...navMatches, ...recordMatches].slice(0, 6);
  }, [searchQuery, records]);

  const notifications = [
    {
      id: 'n1',
      title: user ? 'Session Active' : 'Studio Guest Preview',
      body: user
        ? `Signed in privately as ${user.email}.`
        : 'Sign in to access your saved scans and video repair reports.',
      time: 'Account',
    },
    {
      id: 'n2',
      title: schemaReady ? 'Analysis Studio Online' : 'Connecting Studio',
      body: schemaReady
        ? 'Your moderation scans, safety verdicts, and repaired videos sync automatically.'
        : 'Checking service availability for scans and saved reports.',
      time: 'Service',
    },
  ];

  const initials = settings.profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
    if (user) {
      const res = await signOut();
      addToast({
        title: res.ok ? 'Signed Out' : 'Logout Notice',
        description: res.ok
          ? 'Your studio session was closed safely.'
          : res.error,
        variant: res.ok ? 'info' : 'error',
      });
    }
    navigate('/login');
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-300 ${
          scrolled || mobileMenuOpen
            ? 'border-b border-[#EDE3D5]/12 bg-[#141210]/86 backdrop-blur-xl'
            : 'border-b border-[#EDE3D5]/8 bg-[#151311]/58 backdrop-blur-lg'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Mobile Menu Button */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="cg-interactive-btn inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDE3D5]/14 bg-[#1E1B18]/80 text-[#EDE3D5] lg:hidden"
              aria-label="Open studio navigation"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <BrandLogo to="/app" size="sm" />
          </div>

          {/* Center: Full-Width Architectural Nav Rail (Desktop) */}
          <nav
            aria-label="Studio Navigation"
            className="hidden items-center gap-1 rounded-full border border-[#EDE3D5]/12 bg-[#191613]/75 px-2 py-1 lg:flex"
          >
            {STUDIO_NAV_LINKS.map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to) ||
                  (item.to === '/app/history' &&
                    location.pathname.startsWith('/app/reports'));

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`relative flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'text-[#171513]'
                      : 'text-[#C8B9A6] hover:text-[#EDE3D5]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="studioHeaderActivePill"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-full bg-[#D2AA77]"
                    />
                  )}
                  <img
                    src={item.iconSrc}
                    alt=""
                    aria-hidden="true"
                    className={`relative z-10 h-4 w-4 object-contain transition-opacity ${
                      isActive ? 'opacity-95' : 'opacity-80'
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Command Search + Demo Toggle + Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Expandable Quick Search */}
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C8B9A6]" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search studio..."
                aria-label="Quick studio search"
                className="h-9 w-36 rounded-full border border-[#EDE3D5]/14 bg-[#171513]/85 pr-3 pl-8 text-xs text-[#EDE3D5] placeholder:text-[#9C8E7D] transition-all focus:w-56 focus:border-[#D2AA77] focus:outline-none xl:w-44 xl:focus:w-64"
              />

              <AnimatePresence>
                {searchOpen && searchQuery.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1B1815]/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl"
                  >
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-3 text-xs text-[#C8B9A6]">
                        No matching pages or records for &ldquo;{searchQuery}
                        &rdquo;.
                      </p>
                    ) : (
                      searchResults.map((res, i) => (
                        <button
                          key={i}
                          type="button"
                          onMouseDown={() => {
                            navigate(res.to);
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                        >
                          <span className="truncate">{res.label}</span>
                          <span className="ml-2 rounded bg-[#D2AA77]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#D2AA77]">
                            {res.type}
                          </span>
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/"
              className="cg-interactive-btn hidden h-9 items-center gap-1.5 rounded-full border border-[#EDE3D5]/14 bg-[#1E1B18]/80 px-3 text-xs font-semibold text-[#EDE3D5] hover:border-[#D2AA77]/45 sm:inline-flex"
              title="Go to Homepage"
            >
              <Home className="h-3.5 w-3.5 text-[#D2AA77]" />
              <span className="hidden xl:inline">Home</span>
            </Link>

            <div className="hidden xl:block">
              <StatusBadge
                status={user ? 'CONNECTED' : 'PREVIEW MODE'}
                size="sm"
              />
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#EDE3D5]/14 bg-[#1E1B18]/80 text-[#C8B9A6] transition-colors hover:border-[#D2AA77]/45 hover:text-[#EDE3D5]"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-[#D2AA77]" />
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1B1815]/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
                  >
                    <div className="flex items-center justify-between border-b border-[#EDE3D5]/10 bg-[#151311] px-4 py-3">
                      <span className="text-xs font-bold text-[#EDE3D5]">
                        Studio Telemetry
                      </span>
                      <StatusBadge
                        status={schemaReady ? 'CONNECTED' : 'NOT CONNECTED'}
                        size="sm"
                      />
                    </div>
                    <div className="divide-y divide-[#EDE3D5]/8">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#EDE3D5]">
                              {n.title}
                            </p>
                            <span className="text-[10px] text-[#9C8E7D]">
                              {n.time}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#C8B9A6]">
                            {n.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full border border-[#EDE3D5]/14 bg-[#1E1B18]/80 py-1 pr-2.5 pl-1 transition-colors hover:border-[#D2AA77]/45"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D2AA77] text-xs font-bold text-[#171513]">
                  {initials || 'CG'}
                </div>
                <span className="hidden max-w-24 truncate text-xs font-semibold text-[#EDE3D5] sm:inline">
                  {settings.profile.fullName}
                </span>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1B1815]/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl"
                  >
                    <div className="border-b border-[#EDE3D5]/10 px-3 py-2.5">
                      <p className="truncate text-xs font-bold text-[#EDE3D5]">
                        {settings.profile.fullName}
                      </p>
                      <p className="truncate text-[11px] text-[#C8B9A6]">
                        {settings.profile.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/app/profile');
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                    >
                      <UserCircle className="h-4 w-4 text-[#D2AA77]" />
                      User Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/app/settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                    >
                      <Settings className="h-4 w-4 text-[#D2AA77]" />
                      Studio Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/app/help');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EDE3D5] hover:bg-[#272320]"
                    >
                      <HelpCircle className="h-4 w-4 text-[#D2AA77]" />
                      Help &amp; User Guide
                    </button>
                    <div className="my-1 border-t border-[#EDE3D5]/10" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col justify-between border-r border-[#EDE3D5]/12 bg-[#161412]/95 p-4 shadow-2xl backdrop-blur-xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#EDE3D5]/10 pb-4">
                  <BrandLogo to="/app" size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-1.5 text-[#C8B9A6] hover:bg-[#26221D] hover:text-[#EDE3D5]"
                    aria-label="Close studio navigation"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 space-y-1">
                  {STUDIO_NAV_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-[#D2AA77] text-[#171513]'
                            : 'text-[#C8B9A6] hover:bg-[#24201C] hover:text-[#EDE3D5]'
                        }`
                      }
                    >
                      <img
                        src={item.iconSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-5 w-5 object-contain"
                      />
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                  <NavLink
                    to="/app/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#D2AA77] text-[#171513]'
                          : 'text-[#C8B9A6] hover:bg-[#24201C] hover:text-[#EDE3D5]'
                      }`
                    }
                  >
                    <UserCircle className="h-5 w-5 text-[#D2AA77]" />
                    <span>User Profile</span>
                  </NavLink>
                  <NavLink
                    to="/app/help"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#D2AA77] text-[#171513]'
                          : 'text-[#C8B9A6] hover:bg-[#24201C] hover:text-[#EDE3D5]'
                      }`
                    }
                  >
                    <HelpCircle className="h-5 w-5 text-[#D2AA77]" />
                    <span>Help &amp; User Guide</span>
                  </NavLink>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#EDE3D5]/10 pt-4">
                <NavLink
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-[#C8B9A6] hover:bg-[#24201C]"
                >
                  <Home className="h-4 w-4 text-[#D2AA77]" />
                  Back to Homepage
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
