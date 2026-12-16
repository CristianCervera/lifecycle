import { Navigate, Outlet } from 'react-router';
import { FullScreenLoader } from '../components/ui/Spinner';
import { useConsent } from '../hooks/queries';

/** Until the user signs the consent for their instructor, the app leads to the consent page. */
export function RequireConsent() {
  const consent = useConsent();
  if (consent.isLoading) return <FullScreenLoader />;
  if (consent.data?.required) return <Navigate to="/consent" replace />;
  return <Outlet />;
}
