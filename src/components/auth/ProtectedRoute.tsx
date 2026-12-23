import { Navigate, Outlet } from 'react-router-dom';
import { LoadingState } from '../ui/LoadingState';
import { useAuth } from '../../context/authContextValue';

export function ProtectedRoute() {
  const { owner, loading} = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
        <div className="w-full max-w-sm">
          <LoadingState label="Checking owner session..." />
        </div>
      </div>
    );
  }

  if (!owner) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
