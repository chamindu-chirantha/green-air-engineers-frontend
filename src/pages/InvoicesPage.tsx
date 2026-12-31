import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { InvoiceFormModal } from '../components/invoices/InvoiceFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  createInvoice,
  deleteInvoice,
  downloadInvoicePdf,
  listInvoices,
  updateInvoice,
  type InvoicePayload,
  type InvoiceRecord,
} from '../lib/invoicesApi';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';

const STATUS_BADGE: Record<string, string> = {
  issued: 'bg-[#087DB5]/10 text-[#087DB5]',
  paid: 'bg-[#39A935]/15 text-[#087A3D]',
  draft: 'bg-slate-100 text-slate-700',
  void: 'bg-red-100 text-red-700',
};

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listInvoices({
        q: debouncedQuery,
        fromDate,
        toDate,
        page,
        limit: 10,
      });
      setInvoices(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load invoices.',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, fromDate, toDate, page]);

  useEffect(() => {
    void fetchInvoices();
  }, [fetchInvoices]);

  async function handleSaveRequest(
    payload: InvoicePayload,
    editingId?: string,
  ): Promise<InvoiceRecord> {
    if (editingId) {
      const res = await updateInvoice(editingId, payload);
      return res.invoice;
    }
    const res = await createInvoice(payload);
    return res.invoice;
  }

  function handleSaved(saved: InvoiceRecord, isEdit: boolean) {
    setFeedback(
      isEdit
        ? `Invoice ${saved.invoiceNumber} updated.`
        : `Invoice ${saved.invoiceNumber} created.`,
    );
    void fetchInvoices();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteInvoice(deleteTarget._id);
      setFeedback(`Invoice ${deleteTarget.invoiceNumber} deleted.`);
      setDeleteTarget(null);
      void fetchInvoices();
    } catch (err) {
      setDeleteTarget(null);
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete invoice.',
      );
    }
  }

  const columns: TableColumn<InvoiceRecord>[] = [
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
      header: 'Grand Total (Rs.)',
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
      hideOnMobile: true,
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            STATUS_BADGE[row.status] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {row.status}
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
            title="View & Print Invoice"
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
          <button
            type="button"
            onClick={() => {
              setEditingInvoice(row);
              setModalOpen(true);
            }}
            aria-label={`Edit ${row.invoiceNumber}`}
            title="Update invoice"
            className="rounded-lg p-1.5 text-brand-blue hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.invoiceNumber}`}
            title="Delete invoice"
            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Create, manage, print, and download official GREEN AIR ENGINEERS PDF invoices."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingInvoice(null);
              setModalOpen(true);
            }}
          >
            Create Invoice
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-brand-green-bright/40 bg-brand-green-bright/10 px-4 py-3 text-sm font-medium text-brand-green"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Search & Date Filter */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by invoice #, job #, or customer..."
            aria-label="Search invoices"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-brand-navy placeholder:text-slate-400 focus:border-brand-blue focus:outline-none"
          />
        </div>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter from date"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter to date"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
        />
      </div>

      <DataTable
        columns={columns}
        data={invoices}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle="No invoices found"
        emptyDescription="Create an invoice to generate a GREEN AIR ENGINEERS PDF."
        emptyAction={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingInvoice(null);
              setModalOpen(true);
            }}
          >
            Create Invoice
          </Button>
        }
      />

      {!loading && totalItems > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex-row">
          <p>
            Showing page{' '}
            <span className="font-semibold text-brand-navy">{page}</span> of{' '}
            <span className="font-semibold text-brand-navy">{totalPages}</span> (
            {totalItems} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              icon={<ChevronLeft className="h-4 w-4" />}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              icon={<ChevronRight className="h-4 w-4" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <InvoiceFormModal
        open={modalOpen}
        editingInvoice={editingInvoice}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onSaveRequest={handleSaveRequest}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${deleteTarget?.invoiceNumber ?? ''}?`}
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
