import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { listAcUnits, type AcUnitRecord } from '../../lib/acUnitsApi';
import { ApiError } from '../../lib/api';
import { listCustomers, type CustomerRecord } from '../../lib/customersApi';
import { formatRsNumber } from '../../lib/quotationsApi';
import {
  SERVICE_TYPE_OPTIONS,
  suggestNextServiceDate,
  type ServicePayload,
  type ServiceRecordItem,
  type ServiceStatus,
  type ServiceType,
} from '../../lib/servicesApi';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextAreaField } from '../ui/FormField';

interface ServiceFormModalProps {
  open: boolean;
  editingService: ServiceRecordItem | null;
  fixedCustomerId?: string;
  fixedCustomerLabel?: string;
  fixedUnitId?: string;
  fixedUnitLabel?: string;
  onClose: () => void;
  onSaved: (record: ServiceRecordItem, isEdit: boolean) => void;
  onSaveRequest: (
    payload: ServicePayload,
    editingId?: string,
  ) => Promise<ServiceRecordItem>;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ServiceFormModal({
  open,
  editingService,
  fixedCustomerId,
  fixedCustomerLabel,
  fixedUnitId,
  fixedUnitLabel,
  onClose,
  onSaved,
  onSaveRequest,
}: ServiceFormModalProps) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [units, setUnits] = useState<AcUnitRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [customerACUnitId, setCustomerACUnitId] = useState('');
  const [serviceDate, setServiceDate] = useState(getTodayIso());
  const [nextServiceDate, setNextServiceDate] = useState('');
  const [nextDateManuallyEdited, setNextDateManuallyEdited] = useState(false);
  const [serviceType, setServiceType] = useState<ServiceType>('general_service');
  const [status, setStatus] = useState<ServiceStatus>('completed');
  const [problemDescription, setProblemDescription] = useState('');
  const [workPerformed, setWorkPerformed] = useState('');
  const [partsChargeRs, setPartsChargeRs] = useState('0.00');
  const [labourChargeRs, setLabourChargeRs] = useState('0.00');
  const [discountRs, setDiscountRs] = useState('0.00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || fixedCustomerId) return;
    setLoadingCustomers(true);
    listCustomers({ page: 1, limit: 50 })
      .then((res) => setCustomers(res.items))
      .catch(() => setCustomers([]))
      .finally(() => setLoadingCustomers(false));
  }, [open, fixedCustomerId]);

  useEffect(() => {
    if (!open || fixedUnitId) return;
    if (!customerId) {
      setUnits([]);
      return;
    }
    setLoadingUnits(true);
    listAcUnits({ customerId, page: 1, limit: 50 })
      .then((res) => setUnits(res.items))
      .catch(() => setUnits([]))
      .finally(() => setLoadingUnits(false));
  }, [open, customerId, fixedUnitId]);

  useEffect(() => {
    if (!open) return;
    if (editingService) {
      const cid =
        typeof editingService.customer === 'string'
          ? editingService.customer
          : editingService.customer._id;
      const uid =
        typeof editingService.customerACUnit === 'string'
          ? editingService.customerACUnit
          : editingService.customerACUnit._id;
      setCustomerId(fixedCustomerId || cid);
      setCustomerACUnitId(fixedUnitId || uid);
      setServiceDate(editingService.serviceDate.slice(0, 10));
      setNextServiceDate(editingService.nextServiceDate.slice(0, 10));
      setNextDateManuallyEdited(true);
      setServiceType(editingService.serviceType);
      setStatus(editingService.status);
      setProblemDescription(editingService.problemDescription ?? '');
      setWorkPerformed(editingService.workPerformed);
      setPartsChargeRs((editingService.partsCharge / 100).toFixed(2));
      setLabourChargeRs((editingService.labourCharge / 100).toFixed(2));
      setDiscountRs((editingService.discount / 100).toFixed(2));
      setNotes(editingService.notes ?? '');
    } else {
      const today = getTodayIso();
      setCustomerId(fixedCustomerId ?? '');
      setCustomerACUnitId(fixedUnitId ?? '');
      setServiceDate(today);
      setNextServiceDate('');
      setNextDateManuallyEdited(false);
      setServiceType('general_service');
      setStatus('completed');
      setProblemDescription('');
      setWorkPerformed('');
      setPartsChargeRs('0.00');
      setLabourChargeRs('0.00');
      setDiscountRs('0.00');
      setNotes('');
    }
    setError(null);
  }, [open, editingService, fixedCustomerId, fixedUnitId]);

  // Ask backend for authoritative +4 calendar months suggestion whenever serviceDate changes
  useEffect(() => {
    if (!open || !serviceDate || nextDateManuallyEdited) return;
    let cancelled = false;
    suggestNextServiceDate(serviceDate)
      .then((res) => {
        if (!cancelled) {
          setNextServiceDate(res.nextServiceDate);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, serviceDate, nextDateManuallyEdited]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const partsMinor = Math.max(
    0,
    Math.round((Number.parseFloat(partsChargeRs) || 0) * 100),
  );
  const labourMinor = Math.max(
    0,
    Math.round((Number.parseFloat(labourChargeRs) || 0) * 100),
  );
  const discountMinor = Math.max(
    0,
    Math.round((Number.parseFloat(discountRs) || 0) * 100),
  );
  const totalMinor = Math.max(0, partsMinor + labourMinor - discountMinor);

  async function handleResetNextDate() {
    if (!serviceDate) return;
    setNextDateManuallyEdited(false);
    try {
      const res = await suggestNextServiceDate(serviceDate);
      setNextServiceDate(res.nextServiceDate);
    } catch {
      // ignore
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!customerACUnitId) {
      setError('Please select one of the customer’s AC units.');
      return;
    }
    if (!serviceDate) {
      setError('Service date is required.');
      return;
    }
    if (!workPerformed.trim()) {
      setError('Work performed description is required.');
      return;
    }

    const parts = Number(partsChargeRs || 0);
    const labour = Number(labourChargeRs || 0);
    const discount = Number(discountRs || 0);
    if (
      !Number.isFinite(parts) ||
      parts < 0 ||
      !Number.isFinite(labour) ||
      labour < 0 ||
      !Number.isFinite(discount) ||
      discount < 0
    ) {
      setError('Charges and discount must be valid non-negative numbers.');
      return;
    }
    if (discount > parts + labour) {
      setError('Discount cannot exceed parts + labour charges.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: ServicePayload = {
        customerId,
        customerACUnitId,
        serviceDate,
        nextServiceDate: nextServiceDate || undefined,
        serviceType,
        problemDescription: problemDescription.trim() || undefined,
        workPerformed: workPerformed.trim(),
        partsChargeRs: parts,
        labourChargeRs: labour,
        discountRs: discount,
        notes: notes.trim() || undefined,
        status,
      };
      const saved = await onSaveRequest(payload, editingService?._id);
      onSaved(saved, Boolean(editingService));
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save service record. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#123F70]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="service-modal-title"
              className="text-lg font-bold text-[#123F70]"
            >
              {editingService ? 'Edit Service Record' : 'Log Service & Repair'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Next service date is automatically suggested 4 calendar months after the service date (editable).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#123F70] cursor-pointer"
            aria-label="Close service modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            {fixedCustomerId ? (
              <InputField
                id="service-customer-fixed"
                label="Customer"
                value={fixedCustomerLabel || fixedCustomerId}
                disabled
              />
            ) : (
              <SelectField
                id="service-customer"
                label="Customer"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setCustomerACUnitId('');
                }}
                disabled={loadingCustomers}
                required
                options={[
                  {
                    value: '',
                    label: loadingCustomers
                      ? 'Loading customers...'
                      : 'Select a customer',
                  },
                  ...customers.map((c) => ({
                    value: c._id,
                    label: `${c.fullName} (${c.phoneDisplay || c.phone})`,
                  })),
                ]}
              />
            )}

            {fixedUnitId ? (
              <InputField
                id="service-unit-fixed"
                label="Customer AC Unit"
                value={fixedUnitLabel || fixedUnitId}
                disabled
              />
            ) : (
              <SelectField
                id="service-ac-unit"
                label="Customer AC Unit"
                value={customerACUnitId}
                onChange={(e) => setCustomerACUnitId(e.target.value)}
                disabled={!customerId || loadingUnits}
                required
                options={[
                  {
                    value: '',
                    label: !customerId
                      ? 'Select customer first'
                      : loadingUnits
                        ? 'Loading AC units...'
                        : units.length === 0
                          ? 'No AC units for this customer'
                          : 'Select AC unit',
                  },
                  ...units.map((u) => ({
                    value: u._id,
                    label: `${u.brand} ${u.modelName}${u.installationLocation ? ` (${u.installationLocation})` : ''}`,
                  })),
                ]}
              />
            )}

            <InputField
              id="service-date"
              label="Service Date"
              type="date"
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              required
            />

            <div>
              <InputField
                id="next-service-date"
                label="Next Service Date"
                type="date"
                value={nextServiceDate}
                onChange={(e) => {
                  setNextServiceDate(e.target.value);
                  setNextDateManuallyEdited(true);
                }}
                helperText="Default: +4 calendar months (editable)"
                required
              />
              {nextDateManuallyEdited && (
                <button
                  type="button"
                  onClick={() => void handleResetNextDate()}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#087DB5] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to +4 months
                </button>
              )}
            </div>

            <SelectField
              id="service-type"
              label="Service Type"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as ServiceType)}
              required
              options={SERVICE_TYPE_OPTIONS}
            />

            <SelectField
              id="service-status"
              label="Service Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ServiceStatus)}
              required
              options={[
                { value: 'completed', label: 'Completed' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          </div>

          <TextAreaField
            id="service-problem"
            label="Customer-Reported Problem"
            value={problemDescription}
            onChange={(e) => setProblemDescription(e.target.value)}
            placeholder="Describe any issue reported by the customer (optional)"
            rows={2}
          />

          <TextAreaField
            id="service-work"
            label="Work Performed"
            value={workPerformed}
            onChange={(e) => setWorkPerformed(e.target.value)}
            placeholder="Coil wash, filter cleaning, gas pressure check, component replacement..."
            rows={2}
            required
          />

          {/* Charges & Calculated Total */}
          <div className="rounded-xl border border-slate-200 bg-[#F5F9F7] p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <InputField
                id="service-parts"
                label="Parts Charge (Rs.)"
                type="number"
                min={0}
                step="0.01"
                value={partsChargeRs}
                onChange={(e) => setPartsChargeRs(e.target.value)}
              />
              <InputField
                id="service-labour"
                label="Labour Charge (Rs.)"
                type="number"
                min={0}
                step="0.01"
                value={labourChargeRs}
                onChange={(e) => setLabourChargeRs(e.target.value)}
              />
              <InputField
                id="service-discount"
                label="Discount (Rs.)"
                type="number"
                min={0}
                step="0.01"
                value={discountRs}
                onChange={(e) => setDiscountRs(e.target.value)}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium text-[#123F70]">
                  Total (Rs.)
                </p>
                <div className="rounded-lg border border-[#087A3D]/30 bg-white px-3 py-2 text-right text-sm font-bold text-[#087A3D]">
                  Rs. {formatRsNumber(totalMinor / 100)}
                </div>
              </div>
            </div>
          </div>

          <TextAreaField
            id="service-notes"
            label="Technician / Completion Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional technician notes or follow-up remarks"
            rows={2}
          />

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingService ? 'Update Service Record' : 'Save Service Record'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
