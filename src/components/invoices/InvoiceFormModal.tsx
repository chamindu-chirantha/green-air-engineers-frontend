import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { listAcUnits, type AcUnitRecord } from '../../lib/acUnitsApi';
import { ApiError } from '../../lib/api';
import { listCustomers, type CustomerRecord } from '../../lib/customersApi';
import type {
  InvoicePayload,
  InvoiceRecord,
  InvoiceStatus,
} from '../../lib/invoicesApi';
import { formatRsNumber } from '../../lib/quotationsApi';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextAreaField } from '../ui/FormField';

interface InvoiceItemDraft {
  key: string;
  description: string;
  priceRs: string;
  quantity: string;
}

interface InvoiceFormModalProps {
  open: boolean;
  editingInvoice: InvoiceRecord | null;
  onClose: () => void;
  onSaved: (invoice: InvoiceRecord, isEdit: boolean) => void;
  onSaveRequest: (
    payload: InvoicePayload,
    editingId?: string,
  ) => Promise<InvoiceRecord>;
}

const WARRANTY_PRESETS = [
  'No Warranty',
  '1 Month',
  '3 Months',
  '6 Months',
  '1 Year',
];

function newKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function InvoiceFormModal({
  open,
  editingInvoice,
  onClose,
  onSaved,
  onSaveRequest,
}: InvoiceFormModalProps) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [customerUnits, setCustomerUnits] = useState<AcUnitRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [customerACUnitId, setCustomerACUnitId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [jobNumber, setJobNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(getTodayIso());
  const [status, setStatus] = useState<InvoiceStatus>('issued');
  const [items, setItems] = useState<InvoiceItemDraft[]>([
    { key: newKey(), description: '', priceRs: '', quantity: '1' },
  ]);

  const [warrantyPreset, setWarrantyPreset] = useState('No Warranty');
  const [customWarranty, setCustomWarranty] = useState('');

  const [bankName, setBankName] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [instructions, setInstructions] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoadingCustomers(true);
    listCustomers({ page: 1, limit: 50 })
      .then((res) => setCustomers(res.items))
      .catch(() => setCustomers([]))
      .finally(() => setLoadingCustomers(false));
  }, [open]);

  useEffect(() => {
    if (!open || !customerId) {
      setCustomerUnits([]);
      return;
    }
    listAcUnits({ customerId, page: 1, limit: 50 })
      .then((res) => setCustomerUnits(res.items))
      .catch(() => setCustomerUnits([]));
  }, [open, customerId]);

  useEffect(() => {
    if (!open) return;
    if (editingInvoice) {
      setCustomerId(editingInvoice.customer);
      setCustomerACUnitId(editingInvoice.customerACUnit ?? '');
      setInvoiceNumber(editingInvoice.invoiceNumber);
      setJobNumber(editingInvoice.jobNumber);
      setInvoiceDate(editingInvoice.invoiceDate.slice(0, 10));
      setStatus(editingInvoice.status);
      setItems(
        editingInvoice.items.length > 0
          ? editingInvoice.items.map((item) => ({
              key: item._id ?? newKey(),
              description: item.description,
              priceRs: (item.unitPrice / 100).toFixed(2),
              quantity: String(item.quantity),
            }))
          : [{ key: newKey(), description: '', priceRs: '', quantity: '1' }],
      );

      const savedWarranty = editingInvoice.warrantyPeriod?.trim() || 'No Warranty';
      if (WARRANTY_PRESETS.includes(savedWarranty)) {
        setWarrantyPreset(savedWarranty);
        setCustomWarranty('');
      } else {
        setWarrantyPreset('custom');
        setCustomWarranty(savedWarranty);
      }

      setBankName(editingInvoice.paymentTerms?.bankName ?? '');
      setAccountHolderName(
        editingInvoice.paymentTerms?.accountHolderName ?? '',
      );
      setAccountNumber(editingInvoice.paymentTerms?.accountNumber ?? '');
      setInstructions(editingInvoice.paymentTerms?.instructions ?? '');
      setAdditionalInfo(editingInvoice.paymentTerms?.additionalInfo ?? '');
    } else {
      setCustomerId('');
      setCustomerACUnitId('');
      setInvoiceNumber('');
      setJobNumber('');
      setInvoiceDate(getTodayIso());
      setStatus('issued');
      setItems([{ key: newKey(), description: '', priceRs: '', quantity: '1' }]);
      setWarrantyPreset('No Warranty');
      setCustomWarranty('');
      setBankName('');
      setAccountHolderName('');
      setAccountNumber('');
      setInstructions('');
      setAdditionalInfo('');
    }
    setError(null);
  }, [open, editingInvoice]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedCustomer = customers.find((c) => c._id === customerId) ?? null;

  const lineTotalsMinor = items.map((row) => {
    const price = Number.parseFloat(row.priceRs);
    const qty = Number.parseFloat(row.quantity);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty <= 0) {
      return 0;
    }
    return Math.round(qty * Math.round(price * 100));
  });
  const grandTotalMinor = lineTotalsMinor.reduce((acc, v) => acc + v, 0);

  function addItemRow() {
    setItems((prev) => [
      ...prev,
      { key: newKey(), description: '', priceRs: '', quantity: '1' },
    ]);
  }

  function removeItemRow(key: string) {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.key !== key) : prev,
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!invoiceDate) {
      setError('Please select an invoice date.');
      return;
    }

    const parsedItems: InvoicePayload['items'] = [];
    for (let i = 0; i < items.length; i += 1) {
      const row = items[i];
      const desc = row.description.trim();
      const price = Number(row.priceRs);
      const qty = Number(row.quantity);
      if (!desc) {
        setError(`Item row ${i + 1}: description is required.`);
        return;
      }
      if (!Number.isFinite(price) || price < 0 || row.priceRs.trim() === '') {
        setError(`Item row ${i + 1}: please enter a valid price (Rs.).`);
        return;
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        setError(`Item row ${i + 1}: quantity must be greater than 0.`);
        return;
      }
      parsedItems.push({ description: desc, priceRs: price, quantity: qty });
    }

    const resolvedWarranty =
      warrantyPreset === 'custom'
        ? customWarranty.trim() || 'No Warranty'
        : warrantyPreset;

    setSubmitting(true);
    try {
      const payload: InvoicePayload = {
        customerId,
        customerACUnitId: customerACUnitId || undefined,
        invoiceNumber: invoiceNumber.trim() || undefined,
        jobNumber: jobNumber.trim() || undefined,
        invoiceDate,
        items: parsedItems,
        warrantyPeriod: resolvedWarranty,
        paymentTerms: {
          bankName: bankName.trim() || undefined,
          accountHolderName: accountHolderName.trim() || undefined,
          accountNumber: accountNumber.trim() || undefined,
          instructions: instructions.trim() || undefined,
          additionalInfo: additionalInfo.trim() || undefined,
        },
        status,
      };
      const saved = await onSaveRequest(payload, editingInvoice?._id);
      onSaved(saved, Boolean(editingInvoice));
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save invoice. Please try again.',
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
      aria-labelledby="invoice-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="invoice-modal-title"
              className="text-lg font-bold text-brand-navy"
            >
              {editingInvoice
                ? `Edit Invoice (${editingInvoice.invoiceNumber})`
                : 'Create Invoice'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Line totals and Grand Total calculate automatically in Rs. (supports decimal quantities).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-navy cursor-pointer"
            aria-label="Close invoice modal"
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-6" noValidate>
          {/* Customer & Invoice Info */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-brand-bg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Customer &amp; Invoice Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="invoice-customer"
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

              <SelectField
                id="invoice-ac-unit"
                label="Customer AC Unit (Optional)"
                value={customerACUnitId}
                onChange={(e) => setCustomerACUnitId(e.target.value)}
                disabled={!customerId}
                options={[
                  {
                    value: '',
                    label: customerId
                      ? 'None / General Invoice'
                      : 'Select customer first',
                  },
                  ...customerUnits.map((u) => ({
                    value: u._id,
                    label: `${u.brand} ${u.modelName}${u.installationLocation ? ` (${u.installationLocation})` : ''}`,
                  })),
                ]}
              />

              <InputField
                id="invoice-date"
                label="Invoice Date"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                required
              />

              <InputField
                id="invoice-job-no"
                label="Job Number"
                value={jobNumber}
                onChange={(e) => setJobNumber(e.target.value)}
                placeholder="Auto-generated if left blank"
              />

              <InputField
                id="invoice-number"
                label="Invoice Number"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="Auto-generated if left blank"
              />

              <SelectField
                id="invoice-status"
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                options={[
                  { value: 'issued', label: 'Issued' },
                  { value: 'paid', label: 'Paid (Offline)' },
                  { value: 'draft', label: 'Draft' },
                  { value: 'void', label: 'Void' },
                ]}
              />
            </div>

            {selectedCustomer && (
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-brand-navy">
                  {selectedCustomer.fullName}
                </span>
                {' • '}
                {selectedCustomer.phoneDisplay || selectedCustomer.phone}
                {selectedCustomer.address
                  ? ` • ${selectedCustomer.address}`
                  : ''}
              </div>
            )}
          </div>

          {/* Invoice Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-navy">
                Invoice Items
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={addItemRow}
              >
                Add Item
              </Button>
            </div>

            <div className="space-y-2.5">
              {items.map((row, idx) => {
                const lineTotalRs = formatRsNumber(
                  (lineTotalsMinor[idx] ?? 0) / 100,
                );
                return (
                  <div
                    key={row.key}
                    className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-1">
                      <p className="mb-1.5 text-xs font-medium text-brand-navy">
                        No
                      </p>
                      <div className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-xs font-semibold text-brand-navy">
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                    </div>
                    <div className="sm:col-span-4">
                      <InputField
                        id={`inv-desc-${row.key}`}
                        label="Description"
                        value={row.description}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, description: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="e.g. 18000 BTU Inverter A/C"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <InputField
                        id={`inv-price-${row.key}`}
                        label="Price (Rs)"
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.priceRs}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, priceRs: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <InputField
                        id={`inv-qty-${row.key}`}
                        label="Qty"
                        type="number"
                        min={0.01}
                        step="any"
                        value={row.quantity}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, quantity: e.target.value }
                                : item,
                            ),
                          )
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <p className="mb-1.5 text-xs font-medium text-brand-navy">
                        Total (Rs)
                      </p>
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-sm font-semibold text-brand-navy">
                        {lineTotalRs}
                      </div>
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeItemRow(row.key)}
                        disabled={items.length === 1}
                        aria-label={`Remove item ${idx + 1}`}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grand Total */}
          <div className="rounded-xl border border-brand-green/30 bg-[#A9D08E]/30 p-4">
            <div className="flex items-center justify-between text-base font-bold text-brand-navy">
              <span>Grand Total</span>
              <span className="text-lg text-brand-green">
                Rs. {formatRsNumber(grandTotalMinor / 100)}
              </span>
            </div>
          </div>

          {/* Warranty Period & Payment Terms */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-brand-navy">
                Warranty Period
              </h3>
              <SelectField
                id="invoice-warranty-preset"
                label="Select Warranty"
                value={warrantyPreset}
                onChange={(e) => setWarrantyPreset(e.target.value)}
                options={[
                  ...WARRANTY_PRESETS.map((w) => ({ value: w, label: w })),
                  { value: 'custom', label: 'Custom Warranty Text...' },
                ]}
              />
              {warrantyPreset === 'custom' && (
                <InputField
                  id="invoice-warranty-custom"
                  label="Custom Warranty Period"
                  value={customWarranty}
                  onChange={(e) => setCustomWarranty(e.target.value)}
                  placeholder="e.g. 2 Years Compressor Warranty"
                />
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-brand-navy">
                Payment Terms (Optional)
              </h3>
              <InputField
                id="pt-bank"
                label="Bank Name"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. People's bank (Gangodawila)"
              />
              <InputField
                id="pt-acc-no"
                label="Account Number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Bank account number"
              />
              <InputField
                id="pt-acc-holder"
                label="Account Holder Name"
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="e.g. Green Air Engineers(Pvt)Ltd."
              />
              <InputField
                id="pt-instructions"
                label="Payment Instructions"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Cash or Bank Transfer on completion"
              />
              <TextAreaField
                id="pt-extra"
                label="Additional Payment Info"
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingInvoice ? 'Update Invoice' : 'Save Invoice'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
