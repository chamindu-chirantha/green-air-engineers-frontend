import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Wrench,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { BarChart, DonutChart } from '../components/ui/Charts';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { ApiError } from '../lib/api';
import { downloadInvoicePdf, type InvoiceRecord } from '../lib/invoicesApi';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';
import {
  getReportsSummary,
  type ReportsSummaryResponse,
} from '../lib/reportsApi';
import { SERVICE_TYPE_LABELS } from '../lib/servicesApi';

type InvoiceViewTab = 'all' | 'paid' | 'upcoming';

const STATUS_BADGE: Record<string, string> = {
  issued: 'bg-[#087DB5]/10 text-[#087DB5]',
  paid: 'bg-[#39A935]/15 text-[#087A3D]',
  draft: 'bg-slate-100 text-slate-700',
  void: 'bg-red-100 text-red-700',
};

export function ReportsPage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [activeTab, setActiveTab] = useState<InvoiceViewTab>('all');

  const [data, setData] = useState<ReportsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getReportsSummary({ fromDate, toDate });
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load reports.',
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const invoiceColumns: TableColumn<InvoiceRecord>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      render: (row) => (
        <Link
          to={`/invoices/${row._id}`}
          className="font-semibold text-brand-navy hover:text-brand-blue hover:underline"
        >
          {row.invoiceNumber}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer Name',
      render: (row) => row.customerSnapshot.fullName,
    },
    {
      key: 'invoiceDate',
      header: 'Invoice Date',
      hideOnMobile: true,
      render: (row) => row.invoiceDate.slice(0, 10),
    },
    {
      key: 'jobNumber',
      header: 'Job No',
      hideOnMobile: true,
      render: (row) => row.jobNumber,
    },
    {
      key: 'total',
      header: 'Total (Rs.)',
      align: 'right',
      render: (row) => (
        <span className="font-semibold">
          Rs. {formatRsFromMinorUnits(row.total)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            STATUS_BADGE[row.status] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {row.status === 'paid' ? 'Paid' : row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            to={`/invoices/${row._id}`}
            aria-label={`View ${row.invoiceNumber}`}
            title="View Invoice Details"
            className="rounded-lg p-1.5 text-brand-navy hover:bg-slate-100"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() =>
              void downloadInvoicePdf(row._id, row.invoiceNumber).catch((err) =>
                setError(
                  err instanceof ApiError
                    ? err.message
                    : 'Unable to download invoice PDF.',
                ),
              )
            }
            aria-label={`Download PDF for ${row.invoiceNumber}`}
            title="Download PDF"
            className="rounded-lg p-1.5 text-brand-green hover:bg-brand-green/10 cursor-pointer"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const summary = data?.summary;
  const paidInvoices = data?.paidInvoices ?? [];
  const upcomingPaymentInvoices = data?.upcomingPaymentInvoices ?? [];

  const monthlyTrend = data?.charts?.monthlyTrend ?? [];
  const serviceTypes = data?.charts?.serviceTypes ?? [];

  const SERVICE_TYPE_COLORS = [
    '#087A3D',
    '#087DB5',
    '#39A935',
    '#123F70',
    '#f59e0b',
    '#64748b',
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Completed services, invoiced totals, quotations, paid invoices, and upcoming payment invoices."
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Date Range Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 sm:max-w-md w-full">
          <div>
            <label
              htmlFor="report-from-date"
              className="mb-1 block text-xs font-medium text-brand-navy"
            >
              From Date
            </label>
            <input
              id="report-from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="report-to-date"
              className="mb-1 block text-xs font-medium text-brand-navy"
            >
              To Date
            </label>
            <input
              id="report-to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
            />
          </div>
        </div>

        {(fromDate || toDate) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
          >
            Clear Dates
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Completed Services"
          value={summary?.completedServicesCount ?? 0}
          helperText="Completed service records"
          icon={<Wrench className="h-5 w-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Total Invoiced"
          value={`Rs. ${formatRsFromMinorUnits(summary?.totalInvoicedAmount ?? 0)}`}
          helperText={`${summary?.totalInvoicesCount ?? 0} active invoice(s)`}
          icon={<FileText className="h-5 w-5" />}
          tone="blue"
          loading={loading}
        />
        <StatCard
          label="Total Quotations"
          value={summary?.totalQuotationsCount ?? 0}
          helperText={`Rs. ${formatRsFromMinorUnits(summary?.totalQuotedAmount ?? 0)} quoted`}
          icon={<FileSpreadsheet className="h-5 w-5" />}
          tone="navy"
          loading={loading}
        />
        <StatCard
          label="Paid Invoices"
          value={summary?.paidInvoicesCount ?? 0}
          helperText={`Rs. ${formatRsFromMinorUnits(summary?.paidInvoicesAmount ?? 0)} collected`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Upcoming Payment Invoices"
          value={summary?.upcomingPaymentInvoicesCount ?? 0}
          helperText={`Rs. ${formatRsFromMinorUnits(summary?.upcomingPaymentAmount ?? 0)} pending`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
          loading={loading}
        />
      </div>

      {/* Visual Analytics Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <BarChart
          title="Monthly Invoiced Revenue"
          subtitle="Billed amount (Rs.) over recent months"
          barColor="#087A3D"
          data={monthlyTrend.map((m) => ({
            label: `${m.label} (${m.servicesCount} svc)`,
            value: m.invoicedMinor,
            displayValue: `Rs. ${formatRsFromMinorUnits(m.invoicedMinor)}`,
          }))}
        />

        <DonutChart
          title="Invoice Payment Status"
          subtitle="Paid vs Upcoming Payment invoices"
          centerLabel="Invoices"
          segments={[
            {
              label: 'Paid',
              value: summary?.paidInvoicesCount ?? 0,
              color: '#087A3D',
            },
            {
              label: 'Upcoming Payment',
              value: summary?.upcomingPaymentInvoicesCount ?? 0,
              color: '#f59e0b',
            },
          ]}
        />

        <DonutChart
          title="Services by Type"
          subtitle="Distribution across service categories"
          centerLabel="Services"
          segments={serviceTypes.map((st, idx) => ({
            label: SERVICE_TYPE_LABELS[st.type] ?? st.type,
            value: st.count,
            color: SERVICE_TYPE_COLORS[idx % SERVICE_TYPE_COLORS.length],
          }))}
        />
      </div>

      {/* View Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={activeTab === 'all' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('all')}
        >
          Show Both ({paidInvoices.length + upcomingPaymentInvoices.length})
        </Button>
        <Button
          variant={activeTab === 'paid' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('paid')}
        >
          Paid Invoices ({paidInvoices.length})
        </Button>
        <Button
          variant={activeTab === 'upcoming' ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming Payment Invoices ({upcomingPaymentInvoices.length})
        </Button>
      </div>

      {/* Paid Invoices Table */}
      {(activeTab === 'all' || activeTab === 'paid') && (
        <section className="space-y-3" aria-labelledby="paid-invoices-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="paid-invoices-heading"
                className="text-base font-semibold text-brand-navy"
              >
                Paid Invoices ({paidInvoices.length})
              </h2>
              <p className="text-xs text-slate-500">
                Total Collected: Rs.{' '}
                {formatRsFromMinorUnits(summary?.paidInvoicesAmount ?? 0)}
              </p>
            </div>
          </div>

          <DataTable
            columns={invoiceColumns}
            data={paidInvoices}
            rowKey={(row) => row._id}
            loading={loading}
            emptyTitle="No paid invoices in this range"
            emptyDescription="Invoices marked as Paid will appear here."
          />
        </section>
      )}

      {/* Upcoming Payment Invoices Table */}
      {(activeTab === 'all' || activeTab === 'upcoming') && (
        <section
          className="space-y-3"
          aria-labelledby="upcoming-payment-invoices-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="upcoming-payment-invoices-heading"
                className="text-base font-semibold text-brand-navy"
              >
                Upcoming Payment Invoices ({upcomingPaymentInvoices.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pending Collection: Rs.{' '}
                {formatRsFromMinorUnits(summary?.upcomingPaymentAmount ?? 0)}
              </p>
            </div>
          </div>

          <DataTable
            columns={invoiceColumns}
            data={upcomingPaymentInvoices}
            rowKey={(row) => row._id}
            loading={loading}
            emptyTitle="No upcoming payment invoices"
            emptyDescription="Issued or draft invoices awaiting payment will appear here."
          />
        </section>
      )}
    </div>
  );
}
