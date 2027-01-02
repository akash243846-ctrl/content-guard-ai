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
      <div className="bg-mesh-light flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <BrandLogo to="/" size="md" />
        <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-[#EDE3D5]/15 bg-[#1E1B18] px-5 py-3 shadow-lg">
          <Loader2 className="h-4.5 w-4.5 animate-spin text-[#D2AA77]" />
          <span className="text-sm font-medium text-[#C8B9A6]">
            Verifying workspace session...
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
