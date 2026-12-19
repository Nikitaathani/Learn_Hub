import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from './LoadingState';
import Forbidden from '../pages/Forbidden';

/**
 * Route guard. Redirects unauthenticated users to /login?next=<path> and shows a
 * 403 page when the authenticated user's role is not permitted.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState />;
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Forbidden />;
  }

  return <Outlet />;
}
