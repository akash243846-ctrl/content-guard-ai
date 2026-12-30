import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Code2,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  ShieldAlert,
  UserCircle,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { BrandLogo } from './BrandLogo';

interface NavGroup {
  label: string;
  items: Array<{
    label: string;
    to: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
      { label: 'Content Scanner', to: '/app/scanner', icon: ScanSearch },
      { label: 'Moderation History', to: '/app/history', icon: History },
      { label: 'Reports & Analytics', to: '/app/analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'CONFIGURATION',
    items: [
      {
        label: 'Moderation Policies',
        to: '/app/policies',
        icon: ShieldAlert,
      },
      { label: 'API Integration', to: '/app/api', icon: Code2 },
      { label: 'Settings', to: '/app/settings', icon: Settings },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [
      { label: 'User Profile', to: '/app/profile', icon: UserCircle },
      { label: 'Help & Support', to: '/app/help', icon: HelpCircle },
    ],
  },
];

export function Sidebar() {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    addToast,
  } = useAppContext();
  const { isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotionSafe();

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    if (isAuthenticated) {
      const res = await signOut();
      addToast({
        title: res.ok ? 'Signed Out' : 'Logout Notice',
        description: res.ok
          ? 'Your Supabase session was closed safely.'
          : res.error,
        variant: res.ok ? 'info' : 'error',
      });
    }
    navigate('/login');
  };

  const renderNavContent = (isMobile: boolean) => {
    const collapsed = isMobile ? false : sidebarCollapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-white">
        <div>
          {/* Logo Header */}
          <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
            <BrandLogo to="/app" compact={collapsed} size="sm" />
            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] lg:inline-flex"
                aria-label={
                  collapsed ? 'Expand sidebar' : 'Collapse sidebar'
                }
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Navigation Groups */}
          <nav
            aria-label="Dashboard Navigation"
            className="space-y-6 px-3 py-5"
          >
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                {!collapsed && (
                  <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-[#94A3B8]">
                    {group.label}
                  </p>
                )}
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.end
                      ? location.pathname === item.to
                      : location.pathname.startsWith(item.to);

                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.end}
                          onClick={() => setMobileMenuOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            collapsed ? 'justify-center' : ''
                          } ${
                            isActive
                              ? 'text-[#2563EB]'
                              : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId={
                                isMobile
                                  ? 'mobileActiveSidebarPill'
                                  : 'desktopActiveSidebarPill'
                              }
                              transition={{
                                type: 'spring',
                                stiffness: 380,
                                damping: 30,
                              }}
                              className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2563EB]/10 via-[#4F46E5]/8 to-[#7C3AED]/10 ring-1 ring-[#2563EB]/20"
                            />
                          )}

                          <motion.span
                            whileHover={
                              reducedMotion ? undefined : { scale: 1.12 }
                            }
                            className="relative z-10 shrink-0"
                          >
                            <Icon
                              className={`h-[18px] w-[18px] ${
                                isActive
                                  ? 'text-[#2563EB]'
                                  : 'text-[#64748B] group-hover:text-[#0F172A]'
                              }`}
                              aria-hidden="true"
                            />
                          </motion.span>

                          {!collapsed && (
                            <span className="relative z-10 truncate">
                              {item.label}
                            </span>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Logout Action */}
        <div className="border-t border-[#E2E8F0] p-3">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#DC2626]/8 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>{isAuthenticated ? 'Logout' : 'Sign In'}</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 78 : 262 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="hidden shrink-0 border-r border-[#E2E8F0] bg-white lg:block"
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderNavContent(false)}
        </div>
      </motion.aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="relative z-10 h-full w-72 border-r border-[#E2E8F0] bg-white shadow-2xl"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
