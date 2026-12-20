import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContextValue';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  async function handleConfirmLogout() {
    setLogoutDialogOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-brand-bg text-brand-navy">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onRequestLogout={() => setLogoutDialogOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <Outlet />
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign Out of AC Care"
        description="Are you sure you want to log out? You will need your owner credentials to sign back in."
        confirmLabel="Logout"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
