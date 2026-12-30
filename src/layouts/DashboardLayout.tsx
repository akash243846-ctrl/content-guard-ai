import { CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { showDemoData, setShowDemoData, schemaReady } = useAppContext();
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        {/* Status Strip */}
        <div className="border-b border-[#E2E8F0] bg-gradient-to-r from-[#EFF6FF] via-[#F8FAFC] to-[#F5F3FF] px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#475569]">
              {user && schemaReady ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
              ) : (
                <Info className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              )}
              <span>
                <strong className="font-semibold text-[#0F172A]">
                  {user ? `Signed In (${user.email}):` : 'Direct Workspace Mode:'}
                </strong>{' '}
                {!user
                  ? 'Login & Sign-in are disabled for now.'
                  : schemaReady
                    ? 'Database synced.'
                    : 'Run SQL schema in Supabase SQL Editor.'}{' '}
                {showDemoData
                  ? 'Showing illustrative DEMO DATA fixtures.'
                  : 'Showing live / staged workspace records.'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowDemoData(!showDemoData)}
                className="font-semibold text-[#7C3AED] hover:underline sm:hidden"
              >
                {showDemoData ? 'Show Live View' : 'Show Demo Data'}
              </button>
              <Link
                to="/app/help"
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Supabase Setup &amp; Status &rarr;
              </Link>
            </div>
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
