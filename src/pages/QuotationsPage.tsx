import { Download, Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface PlaceholderQuotation {
  id: string;
  quoteNo: string;
  customer: string;
  date: string;
  amount: string;
  status: string;
}

const TEMP_QUOTATIONS: PlaceholderQuotation[] = [
  {
    id: 'QUO-TEMP-1',
    quoteNo: 'GAE-QUO-0001 (Sample)',
    customer: 'Sample Customer 1 (Placeholder)',
    date: '2026-12-18',
    amount: '4,500.00',
    status: 'Draft',
  },
];

const columns: TableColumn<PlaceholderQuotation>[] = [
  { key: 'quoteNo', header: 'Quotation #', render: (row) => row.quoteNo },
  { key: 'customer', header: 'Customer', render: (row) => row.customer },
  { key: 'date', header: 'Date', render: (row) => row.date, hideOnMobile: true },
  { key: 'amount', header: 'Estimate', align: 'right', render: (row) => row.amount },
  {
    key: 'pdf',
    header: 'PDF',
    align: 'right',
    render: () => (
      <Button variant="secondary" size="sm" icon={<Download className="h-3.5 w-3.5" />}>
        PDF
      </Button>
    ),
  },
];

export function QuotationsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotations"
        description="Prepare separate PDF quotations for AC installation, repair, or AMC proposals."
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
            Create Quotation
          </Button>
        }
      />

      <PlaceholderBanner />

      <DataTable
        columns={columns}
        data={TEMP_QUOTATIONS}
        rowKey={(row) => row.id}
      />
    </div>
  );
}
