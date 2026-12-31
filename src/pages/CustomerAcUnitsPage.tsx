import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AcUnitFormModal } from '../components/acUnits/AcUnitFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import {
  AC_TYPE_LABELS,
  createAcUnit,
  deleteOrArchiveAcUnit,
  listAcUnits,
  restoreAcUnit,
  updateAcUnit,
  type AcUnitPayload,
  type AcUnitRecord,
} from '../lib/acUnitsApi';
import { ApiError } from '../lib/api';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';

interface DeletePromptState {
  unit: AcUnitRecord;
  requireArchive: boolean;
  conflictMessage?: string;
}

export function CustomerAcUnitsPage() {
  const [units, setUnits] = useState<AcUnitRecord[]>([]);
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
  const [editingUnit, setEditingUnit] = useState<AcUnitRecord | null>(null);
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

  const fetchUnits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAcUnits({
        q: debouncedQuery,
        includeArchived,
        page,
        limit: 10,
      });
      setUnits(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load customer AC units.',
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, includeArchived, page]);

  useEffect(() => {
    void fetchUnits();
  }, [fetchUnits]);

  async function handleSaveRequest(
    payload: AcUnitPayload,
    editingId?: string,
  ): Promise<AcUnitRecord> {
    if (editingId) {
      const res = await updateAcUnit(editingId, payload);
      return res.acUnit;
    }
    const res = await createAcUnit(payload);
    return res.acUnit;
  }

  function handleSaved(saved: AcUnitRecord, isEdit: boolean) {
    setFeedback(
      isEdit
        ? `Updated ${saved.brand} ${saved.modelName}.`
        : `Added ${saved.brand} ${saved.modelName}.`,
    );
    void fetchUnits();
  }

  async function handleConfirmDeleteOrArchive() {
    if (!deletePrompt) return;
    const { unit, requireArchive } = deletePrompt;
    try {
      const res = await deleteOrArchiveAcUnit(unit._id, requireArchive);
      if (res.action === 'conflict') {
        setDeletePrompt({
          unit,
          requireArchive: true,
          conflictMessage: `${res.message} (${res.linkedServicesCount} service record(s))`,
        });
        return;
      }
      setDeletePrompt(null);
      setFeedback(res.message);
      void fetchUnits();
    } catch (err) {
      setDeletePrompt(null);
      setError(
        err instanceof ApiError ? err.message : 'Unable to process request.',
      );
    }
  }

  async function handleRestore(unit: AcUnitRecord) {
    try {
      await restoreAcUnit(unit._id);
      setFeedback(`${unit.brand} ${unit.modelName} restored.`);
      void fetchUnits();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to restore AC unit.',
      );
    }
  }

  const columns: TableColumn<AcUnitRecord>[] = [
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
      key: 'brandModel',
      header: 'Brand & Model',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Link
            to={`/ac-units/${row._id}`}
            className="font-medium text-brand-navy hover:text-brand-blue hover:underline"
          >
            {row.brand} {row.modelName}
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
      key: 'acType',
      header: 'Type',
      render: (row) => AC_TYPE_LABELS[row.acType] ?? row.acType,
    },
    {
      key: 'btuCapacity',
      header: 'BTU',
      align: 'right',
      hideOnMobile: true,
      render: (row) => row.btuCapacity.toLocaleString(),
    },
    {
      key: 'priceCapacity',
      header: 'Price Capacity',
      align: 'right',
      hideOnMobile: true,
      render: (row) =>
        row.priceCapacity > 0
          ? `Rs. ${formatRsFromMinorUnits(row.priceCapacity)}`
          : '—',
    },
    {
      key: 'serialNumber',
      header: 'Serial #',
      hideOnMobile: true,
      render: (row) => row.serialNumber || '—',
    },
    {
      key: 'installationLocation',
      header: 'Location',
      hideOnMobile: true,
      render: (row) => row.installationLocation || '—',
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
              setEditingUnit(row);
              setModalOpen(true);
            }}
            aria-label={`Edit ${row.brand} ${row.modelName}`}
            title="Edit AC unit"
            className="rounded-lg p-1.5 text-brand-blue transition-colors hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          {row.isArchived ? (
            <button
              type="button"
              onClick={() => void handleRestore(row)}
              aria-label={`Restore ${row.brand} ${row.modelName}`}
              title="Restore AC unit"
              className="rounded-lg p-1.5 text-brand-green transition-colors hover:bg-brand-green/10 cursor-pointer"
            >
              <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setDeletePrompt({ unit: row, requireArchive: false })
              }
              aria-label={`Delete ${row.brand} ${row.modelName}`}
              title="Delete or archive AC unit"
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
        title="Customer AC Units"
        description="Track customer-owned AC machines separately from any shop-owned equipment."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingUnit(null);
              setModalOpen(true);
            }}
          >
            Add AC Unit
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

      {/* Search & Archive Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by brand, model, serial number, or customer..."
            aria-label="Search customer AC units"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-brand-navy placeholder:text-slate-400 focus:border-brand-blue focus:outline-none"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-brand-navy cursor-pointer">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => {
              setIncludeArchived(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-brand-blue"
          />
          <span>Show archived units</span>
        </label>
      </div>

      <DataTable
        columns={columns}
        data={units}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle={
          debouncedQuery ? 'No matching AC units' : 'No customer AC units yet'
        }
        emptyDescription={
          debouncedQuery
            ? 'Try searching with a different brand, model, serial number, or customer name.'
            : 'Add a customer AC unit to start tracking servicing and repair history.'
        }
        emptyAction={
          !debouncedQuery ? (
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingUnit(null);
                setModalOpen(true);
              }}
            >
              Add AC Unit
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

      <AcUnitFormModal
        open={modalOpen}
        editingUnit={editingUnit}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        onSaveRequest={handleSaveRequest}
      />

      <ConfirmDialog
        open={Boolean(deletePrompt)}
        title={
          deletePrompt?.requireArchive
            ? 'Archive AC Unit Instead'
            : 'Delete AC Unit'
        }
        description={
          deletePrompt?.requireArchive
            ? (deletePrompt.conflictMessage ??
              'This AC unit has linked service history. Archive instead?')
            : `Delete ${deletePrompt?.unit.brand ?? ''} ${deletePrompt?.unit.modelName ?? ''}?`
        }
        confirmLabel={
          deletePrompt?.requireArchive ? 'Archive AC Unit' : 'Delete'
        }
        tone={deletePrompt?.requireArchive ? 'primary' : 'danger'}
        onConfirm={() => void handleConfirmDeleteOrArchive()}
        onCancel={() => setDeletePrompt(null)}
      />
    </div>
  );
}
