import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronRight,
  Database,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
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
  {
    match: '/app/policies',
    title: 'Moderation Policies',
    crumb: 'Moderation Policies',
  },
  {
    match: '/app/api',
    title: 'API Integration',
    crumb: 'API Integration',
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
  { label: 'Configure Moderation Policies', to: '/app/policies' },
  { label: 'API Docs & Integration Status', to: '/app/api' },
  { label: 'User Profile & Account Settings', to: '/app/settings' },
];

export function Topbar() {
  const {
    setMobileMenuOpen,
    showDemoData,
    setShowDemoData,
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
        label: `${r.contentName} (${r.decision} • DEMO)`,
        to: `/app/reports/${r.id}`,
      }));

    return [...navMatches, ...recordMatches].slice(0, 6);
  }, [searchQuery, records]);

  const notifications = [
    {
      id: 'n1',
      title: user ? 'Supabase Auth Active' : 'Direct Workspace Mode',
      body: user
        ? `Signed in as ${user.email}.`
        : 'Login & Sign-in are currently disabled for direct access.',
      time: 'Access Mode',
    },
    {
      id: 'n2',
      title: schemaReady ? 'Database Tables Connected' : 'SQL Setup Needed',
      body: schemaReady
        ? 'Profiles, uploads, rules, and reports sync directly with Supabase.'
        : 'Run supabase/migrations/001_contentguard_schema.sql in SQL Editor.',
      time: 'Supabase DB',
    },
    {
      id: 'n3',
      title: showDemoData ? 'Demo Fixture View Active' : 'Live Workspace Data',
      body: showDemoData
        ? 'Illustrative records marked DEMO DATA are shown.'
        : 'Showing locally staged & Supabase records.',
      time: 'Data Mode',
    },
  ];

  const initials = settings.profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/85 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile Trigger + Title & Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F1F5F9] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-[11px] font-medium text-[#64748B] sm:flex"
            >
              <Link to="/app" className="hover:text-[#2563EB]">
                Workspace
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="truncate text-[#0F172A]">
                {currentRoute.crumb}
              </span>
            </nav>
            <h1 className="truncate text-base font-bold text-[#0F172A] sm:text-lg">
              {currentRoute.title}
            </h1>
          </div>
        </div>

        {/* Center/Right: Search + Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Search */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pages or demo records..."
              aria-label="Quick workspace search"
              className="h-9 w-56 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-9 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:w-72 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />

            <AnimatePresence>
              {searchOpen && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xl"
                >
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[#64748B]">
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
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                      >
                        <span className="truncate">{res.label}</span>
                        <span className="ml-2 rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#2563EB]">
                          {res.type}
                        </span>
                      </button>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Demo Data vs Live Empty State Switcher */}
          <button
            type="button"
            onClick={() => {
              const next = !showDemoData;
              setShowDemoData(next);
              addToast({
                title: next ? 'Demo Data Enabled' : 'Empty Live State Enabled',
                description: next
                  ? 'Showing clearly marked DEMO DATA fixtures across charts and tables.'
                  : 'Hiding demo fixtures to preview zero-record live empty states.',
                variant: 'info',
              });
            }}
            className="hidden items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#2563EB]/30 hover:bg-white sm:inline-flex"
            title="Toggle between illustrative DEMO DATA fixtures and empty Live state"
          >
            <Database className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{showDemoData ? 'Demo Data: On' : 'Live Empty Mode'}</span>
          </button>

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
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            >
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#2563EB]" />
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Workspace Notifications
                    </span>
                    <StatusBadge
                      status={schemaReady ? 'CONNECTED' : 'NOT CONNECTED'}
                      size="sm"
                    />
                  </div>
                  <div className="divide-y divide-[#F1F5F9]">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {n.title}
                          </p>
                          <span className="text-[10px] text-[#94A3B8]">
                            {n.time}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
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
              className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white py-1 pr-2.5 pl-1.5 transition-colors hover:bg-[#F8FAFC]"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-xs font-bold text-white">
                {initials || 'CG'}
              </div>
              <span className="hidden max-w-28 truncate text-xs font-semibold text-[#0F172A] sm:inline">
                {settings.profile.fullName}
              </span>
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xl"
                >
                  <div className="border-b border-[#F1F5F9] px-3 py-2.5">
                    <p className="truncate text-xs font-bold text-[#0F172A]">
                      {settings.profile.fullName}
                    </p>
                    <p className="truncate text-[11px] text-[#64748B]">
                      {settings.profile.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/profile');
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <UserCircle className="h-4 w-4 text-[#64748B]" />
                    User Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Settings className="h-4 w-4 text-[#64748B]" />
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/policies');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Shield className="h-4 w-4 text-[#64748B]" />
                    Moderation Policies
                  </button>
                  <div className="my-1 border-t border-[#F1F5F9]" />
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileOpen(false);
                      if (user) {
                        await signOut();
                        addToast({
                          title: 'Signed Out',
                          description: 'Your Supabase session has ended.',
                          variant: 'info',
                        });
                      }
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/8"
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
