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
import { QuotationFormModal } from '../components/quotations/QuotationFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  createQuotation,
  deleteQuotation,
  downloadQuotationPdf,
  formatRsFromMinorUnits,
  listQuotations,
  updateQuotation,
  type QuotationPayload,
  type QuotationRecord,
} from '../lib/quotationsApi';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  sent: 'bg-[#087DB5]/10 text-[#087DB5]',
  accepted: 'bg-[#39A935]/15 text-[#087A3D]',
  rejected: 'bg-red-100 text-red-700',
  expired: 'bg-amber-100 text-amber-800',
};

export function QuotationsPage() {
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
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
  const [editingQuotation, setEditingQuotation] =
    useState<QuotationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuotationRecord | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchQuotations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listQuotations({
        q: debouncedQuery,
        fromDate,
        toDate,
        page,
        limit: 10,
      });
      setQuotations(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load quotations.',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, fromDate, toDate, page]);

  useEffect(() => {
    void fetchQuotations();
  }, [fetchQuotations]);

  async function handleSaveRequest(
    payload: QuotationPayload,
    editingId?: string,
  ): Promise<QuotationRecord> {
    if (editingId) {
      const res = await updateQuotation(editingId, payload);
      return res.quotation;
    }
    const res = await createQuotation(payload);
    return res.quotation;
  }

  function handleSaved(saved: QuotationRecord, isEdit: boolean) {
    setFeedback(
      isEdit
        ? `Quotation ${saved.quotationNumber} updated.`
        : `Quotation ${saved.quotationNumber} created.`,
    );
    void fetchQuotations();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteQuotation(deleteTarget._id);
      setFeedback(`Quotation ${deleteTarget.quotationNumber} deleted.`);
      setDeleteTarget(null);
      void fetchQuotations();
    } catch (err) {
      setDeleteTarget(null);
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete quotation.',
      );
    }
  }

  const columns: TableColumn<QuotationRecord>[] = [
    {
      key: 'quotationNumber',
      header: 'Quotation #',
      render: (row) => (
        <Link
          to={`/quotations/${row._id}`}
          className="font-semibold text-brand-navy hover:text-brand-blue hover:underline"
        >
          {row.quotationNumber}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.customerSnapshot.fullName,
    },
    {
      key: 'subject',
      header: 'Subject',
      hideOnMobile: true,
      render: (row) => (
        <span className="line-clamp-1 max-w-xs" title={row.subject}>
          {row.subject}
        </span>
      ),
    },
    {
      key: 'quotationDate',
      header: 'Date',
      hideOnMobile: true,
      render: (row) =>
        row.quotationDate ? row.quotationDate.slice(0, 10) : '—',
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
      hideOnMobile: true,
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            STATUS_STYLES[row.status] ?? 'bg-slate-100 text-slate-700'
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
            to={`/quotations/${row._id}`}
            aria-label={`View ${row.quotationNumber}`}
            title="View & Print Quotation"
            className="rounded-lg p-1.5 text-brand-navy transition-colors hover:bg-slate-100"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() =>
              void downloadQuotationPdf(row._id, row.quotationNumber).catch(
                (err) =>
                  setError(
                    err instanceof ApiError
                      ? err.message
                      : 'Unable to download quotation PDF.',
                  ),
              )
            }
            aria-label={`Download PDF for ${row.quotationNumber}`}
            title="Download PDF"
            className="rounded-lg p-1.5 text-brand-green transition-colors hover:bg-brand-green/10 cursor-pointer"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingQuotation(row);
              setModalOpen(true);
            }}
            aria-label={`Edit ${row.quotationNumber}`}
            title="Edit quotation"
            className="rounded-lg p-1.5 text-brand-blue transition-colors hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.quotationNumber}`}
            title="Delete quotation"
            className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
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
        title="Quotations"
        description="Create, manage, print, and download official GREEN AIR ENGINEERS PDF quotations."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingQuotation(null);
              setModalOpen(true);
            }}
          >
            Create Quotation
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
            placeholder="Search by quotation #, customer, or subject..."
            aria-label="Search quotations"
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
        data={quotations}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle={
          debouncedQuery || fromDate || toDate
            ? 'No matching quotations'
            : 'No quotations yet'
        }
        emptyDescription={
          debouncedQuery || fromDate || toDate
            ? 'Try adjusting your search or date range filters.'
            : 'Create your first quotation to generate an official GREEN AIR ENGINEERS PDF.'
        }
        emptyAction={
          !debouncedQuery && !fromDate && !toDate ? (
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingQuotation(null);
                setModalOpen(true);
              }}
            >
              Create Quotation
            </Button>
          ) : undefined
        }
      />

      {/* Pagination */}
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

      <QuotationFormModal
        open={modalOpen}
        editingQuotation={editingQuotation}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onSaveRequest={handleSaveRequest}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Quotation"
        description={`Are you sure you want to delete quotation ${deleteTarget?.quotationNumber ?? ''}?`}
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
