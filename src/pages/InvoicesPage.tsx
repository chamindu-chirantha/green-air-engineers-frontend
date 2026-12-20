import { Download, Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface PlaceholderInvoice {
  id: string;
  invoiceNo: string;
  customer: string;
  date: string;
  amount: string;
  status: string;
}

const TEMP_INVOICES: PlaceholderInvoice[] = [
  {
    id: 'INV-TEMP-1',
    invoiceNo: 'GAE-INV-0001 (Sample)',
    customer: 'Sample Customer 1 (Placeholder)',
    date: '2026-12-18',
    amount: '1,200.00',
    status: 'Issued',
  },
];

const columns: TableColumn<PlaceholderInvoice>[] = [
  { key: 'invoiceNo', header: 'Invoice #', render: (row) => row.invoiceNo },
  { key: 'customer', header: 'Customer', render: (row) => row.customer },
  { key: 'date', header: 'Date', render: (row) => row.date, hideOnMobile: true },
  { key: 'amount', header: 'Total', align: 'right', render: (row) => row.amount },
  {
    key: 'pdf',
    header: 'PDF',
    align: 'right',
    render: () => (
      <Button variant="outline" size="sm" icon={<Download className="h-3.5 w-3.5" />}>
        PDF
      </Button>
    ),
  },
];

export function InvoicesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Generate and download PDF service & repair invoices (offline/cash/bank settlement — no online payment)."
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
            Create Invoice
          </Button>
        }
      />

      <PlaceholderBanner />

      <DataTable
        columns={columns}
        data={TEMP_INVOICES}
        rowKey={(row) => row.id}
      />
    </div>
  );
}
