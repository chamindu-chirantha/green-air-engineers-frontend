import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { ServiceFormModal } from '../components/services/ServiceFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeader } from '../components/ui/PageHeader';
import { AC_TYPE_LABELS, type AcUnitRecord } from '../lib/acUnitsApi';
import { ApiError, apiRequest } from '../lib/api';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';
import {
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  createService,
  deleteService,
  listServices,
  updateService,
  type ServicePayload,
  type ServiceRecordItem,
} from '../lib/servicesApi';

export function AcUnitDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const [unit, setUnit] = useState<AcUnitRecord | null>(null);
  const [services, setServices] = useState<ServiceRecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] =
    useState<ServiceRecordItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceRecordItem | null>(
    null,
  );

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [unitRes, servicesRes] = await Promise.all([
        apiRequest<{ acUnit: AcUnitRecord }>(`/api/ac-units/${id}`),
        listServices({ customerACUnitId: id, limit: 50 }),
      ]);
      setUnit(unitRes.acUnit);
      setServices(servicesRes.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load AC unit.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) {
    return <LoadingState label="Loading AC unit details..." />;
  }

  if (error || !unit) {
    return (
      <div className="space-y-4">
        <Link
          to="/ac-units"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customer AC Units
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error || 'AC unit not found.'}
        </div>
      </div>
    );
  }

  const customerObj =
    typeof unit.customer === 'string' ? null : unit.customer;
  const customerId = customerObj ? customerObj._id : String(unit.customer);
  const customerLabel = customerObj
    ? `${customerObj.fullName} (${customerObj.phoneDisplay || customerObj.phone})`
    : customerId;

  async function handleSaveService(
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

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteService(deleteTarget._id);
      setDeleteTarget(null);
      setFeedback('Service record deleted.');
      void loadDetails();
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
      key: 'serviceDate',
      header: 'Service Date',
      render: (row) => row.serviceDate.slice(0, 10),
    },
    {
      key: 'serviceType',
      header: 'Type',
      render: (row) => SERVICE_TYPE_LABELS[row.serviceType] ?? row.serviceType,
    },
    {
      key: 'workPerformed',
      header: 'Work Performed',
      hideOnMobile: true,
      render: (row) => row.workPerformed,
    },
    {
      key: 'nextServiceDate',
      header: 'Next Service',
      render: (row) => row.nextServiceDate.slice(0, 10),
    },
    {
      key: 'total',
      header: 'Total (Rs.)',
      align: 'right',
      render: (row) => `Rs. ${formatRsFromMinorUnits(row.total)}`,
    },
    {
      key: 'status',
      header: 'Status',
      hideOnMobile: true,
      render: (row) => SERVICE_STATUS_LABELS[row.status] ?? row.status,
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
              setServiceModalOpen(true);
            }}
            aria-label="Edit service record"
            className="rounded-lg p-1.5 text-brand-blue hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Delete service record"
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
      <Link
        to="/ac-units"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Customer AC Units
      </Link>

      <PageHeader
        title={`${unit.brand} ${unit.modelName}`}
        badge={AC_TYPE_LABELS[unit.acType] ?? unit.acType}
        description={`Owner: ${customerObj?.fullName ?? customerId}`}
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingService(null);
              setServiceModalOpen(true);
            }}
          >
            Log Service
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

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-navy">
          AC Unit Specifications
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">Customer</dt>
            <dd className="mt-0.5 font-semibold text-brand-navy">
              <Link
                to={`/customers/${customerId}`}
                className="text-brand-blue hover:underline"
              >
                {customerObj?.fullName ?? customerId}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">BTU</dt>
            <dd className="mt-0.5 text-brand-navy">
              {unit.btuCapacity.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Price Capacity
            </dt>
            <dd className="mt-0.5 text-brand-navy">
              {unit.priceCapacity > 0
                ? `Rs. ${formatRsFromMinorUnits(unit.priceCapacity)}`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Serial Number
            </dt>
            <dd className="mt-0.5 text-brand-navy">{unit.serialNumber || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Location</dt>
            <dd className="mt-0.5 text-brand-navy">
              {unit.installationLocation || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Notes</dt>
            <dd className="mt-0.5 text-brand-navy">{unit.notes || '—'}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-brand-navy">
          Service History ({services.length})
        </h2>
        <DataTable
          columns={columns}
          data={services}
          rowKey={(row) => row._id}
          emptyTitle="No service history for this AC unit"
          emptyDescription="Log a service or repair record to start tracking maintenance."
          emptyAction={
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingService(null);
                setServiceModalOpen(true);
              }}
            >
              Log Service
            </Button>
          }
        />
      </section>

      <ServiceFormModal
        open={serviceModalOpen}
        editingService={editingService}
        fixedCustomerId={customerId}
        fixedCustomerLabel={customerLabel}
        fixedUnitId={unit._id}
        fixedUnitLabel={`${unit.brand} ${unit.modelName}`}
        onClose={() => setServiceModalOpen(false)}
        onSaved={(_saved, isEdit) => {
          setFeedback(
            isEdit ? 'Service record updated.' : 'Service record logged.',
          );
          void loadDetails();
        }}
        onSaveRequest={handleSaveService}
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
