import { Navigate, Outlet } from 'react-router-dom';
import { Button } from '../ui/Button';
import { LoadingState } from '../ui/LoadingState';
import { useAuth } from '../../context/authContextValue';

export function ProtectedRoute() {
  const { owner, loading, connectionError, refreshAuth } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
        <div className="w-full max-w-sm">
          <LoadingState label="Checking owner session..." />
        </div>
      </div>
    );
  }

  if (connectionError) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-brand-navy">Backend Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{connectionError}</p>
          <div className="mt-5">
            <Button variant="primary" onClick={() => void refreshAuth()}>
              Retry Connection
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!owner) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
