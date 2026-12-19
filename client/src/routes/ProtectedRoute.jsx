import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCurrentUser } from '../features/auth/hooks/useAuth.js';
import { Spinner } from '../components/ui/Spinner.jsx';

export function ProtectedRoute() {
  const { data: user, isLoading, isError } = useCurrentUser();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-bg">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" label="Checking session..." />
          <p className="text-sm text-ink-secondary">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
