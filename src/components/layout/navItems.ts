import type { LucideIcon } from 'lucide-react';
import {
  AirVent,
  BarChart3,
  Bell,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Customers', path: '/customers', icon: Users },
  { label: 'Customer AC Units', path: '/ac-units', icon: AirVent },
  { label: 'Services', path: '/services', icon: Wrench },
  { label: 'Reminders', path: '/reminders', icon: Bell },
  { label: 'Invoices', path: '/invoices', icon: FileText },
  { label: 'Quotations', path: '/quotations', icon: FileSpreadsheet },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
];
