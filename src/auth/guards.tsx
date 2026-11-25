import { Navigate, Outlet, useLocation } from 'react-router';
import { FullScreenLoader } from '../components/ui/Spinner';
import type { Role } from '../lib/types';
import { homeFor, useAuth } from './AuthProvider';

export function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, status } = useAuth();
  if (status === 'loading') return <FullScreenLoader />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}
