import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/** Sends logged-out users to /system/login, remembering where they were going. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/system/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}
