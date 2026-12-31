import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ServiceFormModal } from '../components/services/ServiceFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';
import {
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_OPTIONS,
  createService,
  deleteService,
  listServices,
  updateService,
  type ServicePayload,
  type ServiceRecordItem,
} from '../lib/servicesApi';

const STATUS_BADGE: Record<string, string> = {
  completed: 'bg-[#39A935]/15 text-[#087A3D]',
  scheduled: 'bg-[#087DB5]/10 text-[#087DB5]',
  in_progress: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export function ServicesPage() {
  const [services, setServices] = useState<ServiceRecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] =
    useState<ServiceRecordItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceRecordItem | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listServices({
        q: debouncedQuery,
        serviceType: serviceTypeFilter,
        fromDate,
        toDate,
        page,
        limit: 10,
      });
      setServices(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load service records.',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, serviceTypeFilter, fromDate, toDate, page]);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  async function handleSaveRequest(
    payload: ServicePayload,
    editingId?: string,
  ): Promise<ServiceRecordItem> {
    if (editingId) {
      const res = await updateService(editingId, payload);
      return res.serviceRecord;
    }
    const res = await createService(payload);
    return res.serviceRecord;
  }

  function handleSaved(_saved: ServiceRecordItem, isEdit: boolean) {
    setFeedback(
      isEdit ? 'Service record updated.' : 'Service record saved.',
    );
    void fetchServices();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteService(deleteTarget._id);
      setFeedback('Service record deleted.');
      setDeleteTarget(null);
      void fetchServices();
    } catch (err) {
      setDeleteTarget(null);
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete service record.',
      );
    }
  }

  const columns: TableColumn<ServiceRecordItem>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => {
        if (!row.customer) return '—';
        if (typeof row.customer === 'string') return row.customer;
        return (
          <Link
            to={`/customers/${row.customer._id}`}
            className="font-semibold text-brand-navy hover:text-brand-blue hover:underline"
          >
            {row.customer.fullName}
          </Link>
        );
      },
    },
    {
      key: 'acUnit',
      header: 'AC Unit',
      render: (row) => {
        if (!row.customerACUnit) return '—';
        if (typeof row.customerACUnit === 'string') return row.customerACUnit;
        return (
          <Link
            to={`/ac-units/${row.customerACUnit._id}`}
            className="text-brand-blue hover:underline"
          >
            {row.customerACUnit.brand} {row.customerACUnit.modelName}
          </Link>
        );
      },
    },
    {
      key: 'serviceType',
      header: 'Type',
      hideOnMobile: true,
      render: (row) => SERVICE_TYPE_LABELS[row.serviceType] ?? row.serviceType,
    },
    {
      key: 'serviceDate',
      header: 'Service Date',
      render: (row) => row.serviceDate.slice(0, 10),
    },
    {
      key: 'nextServiceDate',
      header: 'Next Service',
      hideOnMobile: true,
      render: (row) => row.nextServiceDate.slice(0, 10),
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
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            STATUS_BADGE[row.status] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {SERVICE_STATUS_LABELS[row.status] ?? row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => {
              setEditingService(row);
              setModalOpen(true);
            }}
            aria-label="Edit service record"
            title="Edit service record"
            className="rounded-lg p-1.5 text-brand-blue hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Delete service record"
            title="Delete service record"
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
        title="Services"
        description="Log AC servicing & repairs. Next service date defaults to 4 calendar months after the service date."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingService(null);
              setModalOpen(true);
            }}
          >
            Add New Service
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

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search customer, AC unit, or work performed..."
            aria-label="Search service records"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-brand-navy placeholder:text-slate-400 focus:border-brand-blue focus:outline-none"
          />
        </div>

        <select
          value={serviceTypeFilter}
          onChange={(e) => {
            setServiceTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by service type"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
        >
          <option value="">All Service Types</option>
          {SERVICE_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          aria-label="From service date"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          aria-label="To service date"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-brand-navy focus:border-brand-blue focus:outline-none"
        />
      </div>

      <DataTable
        columns={columns}
        data={services}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle="No service records found"
        emptyDescription="Log a service or repair record for a customer's AC unit."
        emptyAction={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingService(null);
              setModalOpen(true);
            }}
          >
            Log Service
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

      <ServiceFormModal
        open={modalOpen}
        editingService={editingService}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onSaveRequest={handleSaveRequest}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service Record"
        description="Are you sure you want to delete this service record?"
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
