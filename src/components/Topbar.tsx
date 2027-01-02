import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronRight,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  UserCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { StatusBadge } from './StatusBadge';

const ROUTE_TITLES: Array<{ match: string; title: string; crumb: string }> = [
  { match: '/app/scanner', title: 'Content Scanner', crumb: 'Content Scanner' },
  {
    match: '/app/history',
    title: 'Moderation History',
    crumb: 'Moderation History',
  },
  {
    match: '/app/reports',
    title: 'Moderation Report',
    crumb: 'Moderation Report',
  },
  {
    match: '/app/analytics',
    title: 'Reports & Analytics',
    crumb: 'Reports & Analytics',
  },
  { match: '/app/settings', title: 'User Settings', crumb: 'Settings' },
  { match: '/app/profile', title: 'User Profile', crumb: 'User Profile' },
  { match: '/app/help', title: 'Help & Support', crumb: 'Help & Support' },
  { match: '/app', title: 'Overview', crumb: 'Overview' },
];

const QUICK_NAV_ITEMS = [
  { label: 'Scan Image, Video, Audio, or Text', to: '/app/scanner' },
  { label: 'Browse Moderation History', to: '/app/history' },
  { label: 'View Reports & Analytics', to: '/app/analytics' },
  { label: 'User Profile & Account Settings', to: '/app/settings' },
  { label: 'Help & Support', to: '/app/help' },
];

export function Topbar() {
  const {
    setMobileMenuOpen,
    settings,
    records,
    schemaReady,
    addToast,
  } = useAppContext();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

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

  const currentRoute = useMemo(() => {
    return (
      ROUTE_TITLES.find((r) =>
        r.match === '/app'
          ? location.pathname === '/app'
          : location.pathname.startsWith(r.match)
      ) ?? ROUTE_TITLES[ROUTE_TITLES.length - 1]
    );
  }, [location.pathname]);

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
      title: user ? 'Session Active' : 'Workspace Guest Preview',
      body: user
        ? `Signed in as ${user.email}.`
        : 'Sign in to access your saved scans and video repair reports.',
      time: 'Account',
    },
    {
      id: 'n2',
      title: schemaReady ? 'Analysis Service Online' : 'Connecting Workspace',
      body: schemaReady
        ? 'Your moderation scans, safety verdicts, and video repair reports sync automatically.'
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

  return (
    <header className="sticky top-0 z-30 border-b border-[#EDE3D5]/10 bg-[#151311]/70 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Mobile Trigger + Title & Breadcrumb */}
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="cg-interactive-btn inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EDE3D5]/15 bg-[#231F1B] text-[#EDE3D5] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-[11px] font-medium text-[#C8B9A6] sm:flex"
            >
              <Link to="/" className="hover:text-[#D2AA77]">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" />
              <Link to="/app" className="hover:text-[#D2AA77]">
                Workspace
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="truncate text-[#EDE3D5]">
                {currentRoute.crumb}
              </span>
            </nav>
            <h1 className="truncate text-base font-extrabold text-[#EDE3D5] sm:text-lg">
              {currentRoute.title}
            </h1>
          </div>
        </div>

        {/* Center/Right: Search + Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Search */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C8B9A6]" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scans or pages..."
              aria-label="Quick workspace search"
              className="h-9 w-56 rounded-xl border border-[#EDE3D5]/14 bg-[#151311] pr-3 pl-9 text-xs text-[#EDE3D5] placeholder:text-[#9C8E7D] transition-all focus:w-72 focus:border-[#D2AA77] focus:bg-[#1E1B18] focus:outline-none"
            />

            <AnimatePresence>
              {searchOpen && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1E1B18] p-1.5 shadow-2xl shadow-black/50"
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

          {/* Quick Back to Homepage */}
          <Link
            to="/"
            className="cg-interactive-btn inline-flex items-center gap-1.5 rounded-xl border border-[#EDE3D5]/15 bg-[#231F1B] px-3 py-1.5 text-xs font-bold text-[#EDE3D5] hover:border-[#D2AA77]/45 hover:bg-[#2B2621]"
            title="Go to Homepage"
          >
            <Home className="h-3.5 w-3.5 text-[#D2AA77]" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          <div className="hidden xl:block">
            <StatusBadge status={user ? 'CONNECTED' : 'PREVIEW MODE'} size="sm" />
          </div>

          {/* Notifications Popover */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDE3D5]/15 bg-[#231F1B] text-[#C8B9A6] transition-colors hover:border-[#D2AA77]/40 hover:text-[#EDE3D5]"
            >
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#D2AA77]" />
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1E1B18] shadow-2xl shadow-black/50"
                >
                  <div className="flex items-center justify-between border-b border-[#EDE3D5]/10 bg-[#171513] px-4 py-3">
                    <span className="text-xs font-bold text-[#EDE3D5]">
                      Workspace Notifications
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

          {/* User Profile Menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-label="Open profile menu"
              className="flex items-center gap-2 rounded-xl border border-[#EDE3D5]/15 bg-[#231F1B] py-1 pr-2.5 pl-1.5 transition-colors hover:border-[#D2AA77]/45"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D2AA77] text-xs font-bold text-[#171513]">
                {initials || 'CG'}
              </div>
              <span className="hidden max-w-28 truncate text-xs font-semibold text-[#EDE3D5] sm:inline">
                {settings.profile.fullName}
              </span>
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#EDE3D5]/15 bg-[#1E1B18] p-1.5 shadow-2xl shadow-black/50"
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
                    Workspace Settings
                  </button>
                  <div className="my-1 border-t border-[#EDE3D5]/10" />
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileOpen(false);
                      if (user) {
                        await signOut();
                        addToast({
                          title: 'Signed Out',
                          description: 'Your workspace session has ended safely.',
                          variant: 'info',
                        });
                      }
                      navigate('/login');
                    }}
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
  );
}
