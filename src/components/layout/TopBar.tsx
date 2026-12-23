import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, UserCircle2 } from 'lucide-react';
import { useAuth } from '../../context/authContextValue';
import { ThemeToggle } from '../ui/ThemeToggle';
import { NAV_ITEMS } from './navItems';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const location = useLocation();
  const { owner } = useAuth();
  const currentItem =
    NAV_ITEMS.find((item) =>
      item.path === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.path),
    ) ?? { label: 'AC Care' };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-brand-navy hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            GREEN AIR ENGINEERS
          </p>
          <p className="text-sm font-semibold text-brand-navy sm:text-base">
            {currentItem.label}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />

        <Link
          to="/reminders"
          className="relative rounded-lg p-2 text-brand-navy transition-colors hover:bg-brand-bg"
          aria-label="View service reminders"
        >
          <Bell className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          <span
            className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-green-bright"
            aria-hidden="true"
          />
        </Link>

        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-brand-bg px-3 py-1.5">
          <UserCircle2 className="h-5 w-5 text-brand-green" aria-hidden="true" />
          <span className="hidden max-w-45 truncate text-xs font-semibold text-brand-navy sm:inline">
            {owner?.name || owner?.email || 'Shop Owner'}
          </span>
        </div>
      </div>
    </header>
  );
}
