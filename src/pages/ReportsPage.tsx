import { BarChart3, Calendar, FileText, Wrench } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';
import { StatCard } from '../components/ui/StatCard';

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Monthly service volume, billed totals, and upcoming maintenance summaries."
      />

      <PlaceholderBanner />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Completed Services"
          value="—"
          helperText="Placeholder (awaiting backend)"
          icon={<Wrench className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Total Invoiced"
          value="—"
          helperText="Placeholder (awaiting backend)"
          icon={<FileText className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Upcoming Due (30 Days)"
          value="—"
          helperText="Placeholder (awaiting backend)"
          icon={<Calendar className="h-5 w-5" />}
          tone="navy"
        />
      </div>

      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title="Reports will populate after backend integration"
        description="Once service records and invoices are stored in MongoDB Atlas, summary reports and date-range filters will appear here."
      />
    </div>
  );
}
