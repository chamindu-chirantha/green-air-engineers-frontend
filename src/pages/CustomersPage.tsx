import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { CustomerFormModal } from '../components/customers/CustomerFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  createCustomer,
  deleteOrArchiveCustomer,
  listCustomers,
  restoreCustomer,
  updateCustomer,
  type CustomerPayload,
  type CustomerRecord,
} from '../lib/customersApi';

interface DeletePromptState {
  customer: CustomerRecord;
  requireArchive: boolean;
  conflictMessage?: string;
}

export function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null,
  );
  const [deletePrompt, setDeletePrompt] = useState<DeletePromptState | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCustomers({
        q: debouncedQuery,
        page,
        limit: 10,
        includeArchived,
      });
      setCustomers(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load customers.',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, page, includeArchived]);

  useEffect(() => {
    void fetchCustomers();
  }, [fetchCustomers]);

  async function handleSaveRequest(
    payload: CustomerPayload,
    editingId?: string,
  ): Promise<CustomerRecord> {
    if (editingId) {
      const res = await updateCustomer(editingId, payload);
      return res.customer;
    }
    const res = await createCustomer(payload);
    return res.customer;
  }

  function handleSaved(_customer: CustomerRecord, isEdit: boolean) {
    setFeedback(
      isEdit ? 'Customer updated successfully.' : 'Customer added successfully.',
    );
    void fetchCustomers();
  }

  async function handleConfirmDeleteOrArchive() {
    if (!deletePrompt) return;
    const { customer, requireArchive } = deletePrompt;
    try {
      const result = await deleteOrArchiveCustomer(customer._id, requireArchive);
      if (result.action === 'conflict') {
        setDeletePrompt({
          customer,
          requireArchive: true,
          conflictMessage: `${result.message} (${result.linkedUnitsCount} AC unit(s), ${result.linkedServicesCount} service record(s))`,
        });
        return;
      }
      setDeletePrompt(null);
      setFeedback(result.message);
      void fetchCustomers();
    } catch (err) {
      setDeletePrompt(null);
      setError(
        err instanceof ApiError ? err.message : 'Unable to process request.',
      );
    }
  }

  async function handleRestore(customer: CustomerRecord) {
    try {
      await restoreCustomer(customer._id);
      setFeedback(`${customer.fullName} restored to active customers.`);
      void fetchCustomers();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to restore customer.',
      );
    }
  }

  const columns: TableColumn<CustomerRecord>[] = [
    {
      key: 'fullName',
      header: 'Full Name',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Link
            to={`/customers/${row._id}`}
            className="font-semibold text-brand-navy hover:text-brand-blue hover:underline"
          >
            {row.fullName}
          </Link>
          {row.isArchived && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              Archived
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone Number',
      render: (row) => row.phoneDisplay || row.phone,
    },
    {
      key: 'email',
      header: 'Email Address',
      render: (row) => row.email || '—',
      hideOnMobile: true,
    },
    {
      key: 'registerDate',
      header: 'Register Date',
      render: (row) =>
        row.registerDate ? row.registerDate.slice(0, 10) : '—',
      hideOnMobile: true,
    },
    {
      key: 'consent',
      header: 'Consent',
      hideOnMobile: true,
      render: (row) => {
        const status = row.consent?.status ?? 'pending';
        const badgeStyle =
          status === 'granted'
            ? 'bg-[#39A935]/15 text-[#087A3D]'
            : status === 'revoked'
              ? 'bg-red-100 text-red-700'
              : 'bg-slate-100 text-slate-700';
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {status}
          </span>
        );
      },
    },
    {
      key: 'unitsCount',
      header: 'AC Units',
      align: 'center',
      render: (row) => row.unitsCount ?? 0,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            to={`/customers/${row._id}`}
            aria-label={`View ${row.fullName}`}
            title="View customer details"
            className="rounded-lg p-1.5 text-brand-navy transition-colors hover:bg-slate-100"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(row);
              setModalOpen(true);
            }}
            aria-label={`Edit ${row.fullName}`}
            title="Edit customer"
            className="rounded-lg p-1.5 text-brand-blue transition-colors hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          {row.isArchived ? (
            <button
              type="button"
              onClick={() => void handleRestore(row)}
              aria-label={`Restore ${row.fullName}`}
              title="Restore customer"
              className="rounded-lg p-1.5 text-brand-green transition-colors hover:bg-brand-green/10 cursor-pointer"
            >
              <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setDeletePrompt({ customer: row, requireArchive: false })
              }
              aria-label={`Delete ${row.fullName}`}
              title="Delete or archive customer"
              className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage single-shop customers, Sri Lankan phone numbers, notification preferences, and consent."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingCustomer(null);
              setModalOpen(true);
            }}
          >
            Add Customer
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

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by customer name or phone..."
            aria-label="Search customers by name or phone"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-brand-navy placeholder:text-slate-400 focus:border-brand-blue focus:outline-none"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-brand-navy cursor-pointer">
          <input
            // type="checkbox"
            checked={includeArchived}
            onChange={(e) => {
              setIncludeArchived(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-brand-blue"
          />
          {/* <span>Show archived customers</span> */}
        </label>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle={
          debouncedQuery ? 'No matching customers' : 'No customers yet'
        }
        emptyDescription={
          debouncedQuery
            ? 'Try searching with a different name or Sri Lankan phone number.'
            : 'Add your first customer to begin tracking AC units and service history.'
        }
        emptyAction={
          !debouncedQuery ? (
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingCustomer(null);
                setModalOpen(true);
              }}
            >
              Add Customer
            </Button>
          ) : undefined
        }
      />

      {/* Pagination */}
      {!loading && totalItems > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex-row">
          <p>
            Showing page <span className="font-semibold text-brand-navy">{page}</span> of{' '}
            <span className="font-semibold text-brand-navy">{totalPages}</span> ({totalItems}{' '}
            total)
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

      <CustomerFormModal
        open={modalOpen}
        editingCustomer={editingCustomer}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onSaveRequest={handleSaveRequest}
      />

      <ConfirmDialog
        open={Boolean(deletePrompt)}
        title={
          deletePrompt?.requireArchive
            ? 'Archive Customer Instead'
            : 'Delete Customer'
        }
        description={
          deletePrompt?.requireArchive
            ? (deletePrompt.conflictMessage ??
              'This customer has linked records. Archive instead to preserve history?')
            : `Delete ${deletePrompt?.customer.fullName ?? 'this customer'}? Customers without linked AC units or services are permanently deleted.`
        }
        confirmLabel={
          deletePrompt?.requireArchive ? 'Archive Customer' : 'Delete'
        }
        tone={deletePrompt?.requireArchive ? 'primary' : 'danger'}
        onConfirm={() => void handleConfirmDeleteOrArchive()}
        onCancel={() => setDeletePrompt(null)}
      />
    </div>
  );
}
