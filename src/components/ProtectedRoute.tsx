import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
        <BrandLogo to="/" size="md" />
        <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3 shadow-xs">
          <Loader2 className="h-4.5 w-4.5 animate-spin text-[#2563EB]" />
          <span className="text-sm font-medium text-[#475569]">
            Verifying Supabase session...
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <>{children}</>;
}
