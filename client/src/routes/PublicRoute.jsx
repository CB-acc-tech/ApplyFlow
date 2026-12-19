import { Navigate, Outlet } from 'react-router-dom';
import { useCurrentUser } from '../features/auth/hooks/useAuth.js';
import { Spinner } from '../components/ui/Spinner.jsx';

export function PublicRoute() {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-bg">
        <Spinner size="lg" label="Loading..." />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
