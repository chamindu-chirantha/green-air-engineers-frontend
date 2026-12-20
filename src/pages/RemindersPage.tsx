import { Bell } from 'lucide-react';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface PlaceholderReminder {
  id: string;
  customer: string;
  acUnit: string;
  nextServiceDate: string;
  reminderDate: string;
  status: string;
}

const TEMP_REMINDERS: PlaceholderReminder[] = [
  {
    id: 'REM-TEMP-1',
    customer: 'Sample Customer 1 (Placeholder)',
    acUnit: 'Split AC 1.5 Ton',
    nextServiceDate: '2027-04-18',
    reminderDate: '2027-04-15 (3 days prior)',
    status: 'Upcoming',
  },
];

const columns: TableColumn<PlaceholderReminder>[] = [
  { key: 'customer', header: 'Customer', render: (row) => row.customer },
  { key: 'acUnit', header: 'AC Unit', render: (row) => row.acUnit },
  { key: 'nextServiceDate', header: 'Next Service Date', render: (row) => row.nextServiceDate },
  {
    key: 'reminderDate',
    header: 'Reminder Trigger',
    render: (row) => row.reminderDate,
    hideOnMobile: true,
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-xs font-semibold text-brand-blue">
        <Bell className="h-3 w-3" aria-hidden="true" />
        {row.status}
      </span>
    ),
  },
];

export function RemindersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reminders"
        description="Automated customer reminders scheduled 3 days before each saved next service date."
      />

      <PlaceholderBanner />

      <DataTable
        columns={columns}
        data={TEMP_REMINDERS}
        rowKey={(row) => row.id}
      />
    </div>
  );
}
