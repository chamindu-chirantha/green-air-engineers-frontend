import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { ACType, AcUnitPayload, AcUnitRecord } from '../../lib/acUnitsApi';
import { ApiError } from '../../lib/api';
import { listCustomers, type CustomerRecord } from '../../lib/customersApi';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextAreaField } from '../ui/FormField';

interface AcUnitFormModalProps {
  open: boolean;
  editingUnit: AcUnitRecord | null;
  fixedCustomerId?: string;
  fixedCustomerLabel?: string;
  onClose: () => void;
  onSaved: (unit: AcUnitRecord, isEdit: boolean) => void;
  onSaveRequest: (
    payload: AcUnitPayload,
    editingId?: string,
  ) => Promise<AcUnitRecord>;
}

export function AcUnitFormModal({
  open,
  editingUnit,
  fixedCustomerId,
  fixedCustomerLabel,
  onClose,
  onSaved,
  onSaveRequest,
}: AcUnitFormModalProps) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [brand, setBrand] = useState('');
  const [modelName, setModelName] = useState('');
  const [acType, setAcType] = useState<ACType>('split');
  const [btuCapacity, setBtuCapacity] = useState('12000');
  const [priceCapacityRs, setPriceCapacityRs] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [installationLocation, setInstallationLocation] = useState('');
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
    if (!open) return;
    if (editingUnit) {
      const resolvedCustomerId =
        typeof editingUnit.customer === 'string'
          ? editingUnit.customer
          : editingUnit.customer._id;
      setCustomerId(fixedCustomerId || resolvedCustomerId);
      setBrand(editingUnit.brand);
      setModelName(editingUnit.modelName);
      setAcType(editingUnit.acType);
      setBtuCapacity(String(editingUnit.btuCapacity));
      setPriceCapacityRs(
        editingUnit.priceCapacity > 0
          ? (editingUnit.priceCapacity / 100).toFixed(2)
          : '',
      );
      setSerialNumber(editingUnit.serialNumber ?? '');
      setInstallationLocation(editingUnit.installationLocation ?? '');
      setNotes(editingUnit.notes ?? '');
    } else {
      setCustomerId(fixedCustomerId ?? '');
      setBrand('');
      setModelName('');
      setAcType('split');
      setBtuCapacity('12000');
      setPriceCapacityRs('');
      setSerialNumber('');
      setInstallationLocation('');
      setNotes('');
    }
    setError(null);
  }, [open, editingUnit, fixedCustomerId]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!brand.trim()) {
      setError('Brand is required.');
      return;
    }
    if (!modelName.trim()) {
      setError('Model is required.');
      return;
    }
    const btu = Number(btuCapacity);
    if (!Number.isInteger(btu) || btu < 3000) {
      setError('BTU capacity must be a whole number of at least 3000.');
      return;
    }

    let parsedPrice: number | undefined;
    if (priceCapacityRs.trim() !== '') {
      const n = Number(priceCapacityRs);
      if (!Number.isFinite(n) || n < 0) {
        setError('Price capacity (Rs.) must be a valid non-negative number.');
        return;
      }
      parsedPrice = n;
    }

    setSubmitting(true);
    try {
      const payload: AcUnitPayload = {
        customerId,
        brand: brand.trim(),
        modelName: modelName.trim(),
        acType,
        btuCapacity: btu,
        priceCapacityRs: parsedPrice,
        serialNumber: serialNumber.trim() || undefined,
        installationLocation: installationLocation.trim() || undefined,
        notes: notes.trim() || undefined,
      };
      const saved = await onSaveRequest(payload, editingUnit?._id);
      onSaved(saved, Boolean(editingUnit));
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save AC unit. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ac-unit-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="ac-unit-modal-title"
              className="text-lg font-bold text-brand-navy"
            >
              {editingUnit ? 'Edit Customer AC Unit' : 'Add Customer AC Unit'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Customer-owned AC unit details (separate from shop-owned equipment).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-navy cursor-pointer"
            aria-label="Close AC unit modal"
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
          {fixedCustomerId ? (
            <InputField
              id="ac-unit-customer-fixed"
              label="Customer"
              value={fixedCustomerLabel || fixedCustomerId}
              disabled
            />
          ) : (
            <SelectField
              id="ac-unit-customer"
              label="Customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="ac-unit-brand"
              label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="e.g. Daikin, LG, Panasonic"
              required
            />
            <InputField
              id="ac-unit-model"
              label="Model"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="e.g. FTKF50UV"
              required
            />
            <SelectField
              id="ac-unit-type"
              label="AC Type"
              value={acType}
              onChange={(e) => setAcType(e.target.value as ACType)}
              required
              options={[
                { value: 'split', label: 'Split' },
                { value: 'inverter', label: 'Inverter' },
                { value: 'window', label: 'Window' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <InputField
              id="ac-unit-btu"
              label="BTU"
              type="number"
              min={3000}
              step={1000}
              value={btuCapacity}
              onChange={(e) => setBtuCapacity(e.target.value)}
              placeholder="e.g. 12000, 18000, 24000"
              required
            />
            <InputField
              id="ac-unit-price-capacity"
              label="Price Capacity (Rs.)"
              type="number"
              min={0}
              step="0.01"
              value={priceCapacityRs}
              onChange={(e) => setPriceCapacityRs(e.target.value)}
              placeholder="0.00 (optional)"
            />
            <InputField
              id="ac-unit-serial"
              label="Serial Number"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <InputField
            id="ac-unit-location"
            label="Installation Location"
            value={installationLocation}
            onChange={(e) => setInstallationLocation(e.target.value)}
            placeholder="e.g. Master Bedroom, 2nd Floor Hall"
          />

          <TextAreaField
            id="ac-unit-notes"
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional unit notes..."
            rows={2}
          />

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingUnit ? 'Update AC Unit' : 'Save AC Unit'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
