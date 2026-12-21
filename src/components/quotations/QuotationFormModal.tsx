import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { listCustomers, type CustomerRecord } from '../../lib/customersApi';
import {
  formatRsNumber,
  type QuotationPayload,
  type QuotationRecord,
  type QuotationStatus,
} from '../../lib/quotationsApi';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextAreaField } from '../ui/FormField';

interface ItemDraft {
  key: string;
  description: string;
  quantity: string;
  rateRs: string;
}

interface ExtraChargeDraft {
  key: string;
  description: string;
  amountRs: string;
}

interface QuotationFormModalProps {
  open: boolean;
  editingQuotation: QuotationRecord | null;
  onClose: () => void;
  onSaved: (quotation: QuotationRecord, isEdit: boolean) => void;
  onSaveRequest: (
    payload: QuotationPayload,
    editingId?: string,
  ) => Promise<QuotationRecord>;
}

const DEFAULT_TERMS =
  'This Quotation valid for five days from the date of issue.';

function newKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function QuotationFormModal({
  open,
  editingQuotation,
  onClose,
  onSaved,
  onSaveRequest,
}: QuotationFormModalProps) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [quotationDate, setQuotationDate] = useState(getTodayIso());
  const [subject, setSubject] = useState('');
  const [status, setStatus] = useState<QuotationStatus>('draft');
  const [items, setItems] = useState<ItemDraft[]>([
    { key: newKey(), description: '', quantity: '1', rateRs: '' },
  ]);
  const [extraCharges, setExtraCharges] = useState<ExtraChargeDraft[]>([]);
  const [warrantyPeriod, setWarrantyPeriod] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState(DEFAULT_TERMS);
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
    if (!open) return;
    if (editingQuotation) {
      setCustomerId(editingQuotation.customer);
      setQuotationDate(
        editingQuotation.quotationDate
          ? editingQuotation.quotationDate.slice(0, 10)
          : getTodayIso(),
      );
      setSubject(editingQuotation.subject);
      setStatus(editingQuotation.status);
      setItems(
        editingQuotation.items.length > 0
          ? editingQuotation.items.map((item) => ({
              key: item._id ?? newKey(),
              description: item.description,
              quantity: String(item.quantity),
              rateRs: (item.unitPrice / 100).toFixed(2),
            }))
          : [{ key: newKey(), description: '', quantity: '1', rateRs: '' }],
      );
      setExtraCharges(
        editingQuotation.extraCharges.map((extra) => ({
          key: extra._id ?? newKey(),
          description: extra.description,
          amountRs: (extra.amount / 100).toFixed(2),
        })),
      );
      setWarrantyPeriod(editingQuotation.warrantyPeriod ?? '');
      setTermsAndConditions(
        editingQuotation.termsAndConditions ?? DEFAULT_TERMS,
      );
    } else {
      setCustomerId('');
      setQuotationDate(getTodayIso());
      setSubject('');
      setStatus('draft');
      setItems([{ key: newKey(), description: '', quantity: '1', rateRs: '' }]);
      setExtraCharges([]);
      setWarrantyPeriod('');
      setTermsAndConditions(DEFAULT_TERMS);
    }
    setError(null);
  }, [open, editingQuotation]);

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

  // Automatic calculations in integer minor units to avoid float rounding drift
  const itemLineTotalsMinor = items.map((row) => {
    const qty = Number.parseInt(row.quantity, 10);
    const rate = Number.parseFloat(row.rateRs);
    if (!Number.isInteger(qty) || qty < 1 || !Number.isFinite(rate) || rate < 0) {
      return 0;
    }
    return qty * Math.round(rate * 100);
  });

  const subtotalMinor = itemLineTotalsMinor.reduce((acc, val) => acc + val, 0);
  const extraChargesMinor = extraCharges.reduce((acc, row) => {
    const amount = Number.parseFloat(row.amountRs);
    if (!Number.isFinite(amount) || amount < 0) return acc;
    return acc + Math.round(amount * 100);
  }, 0);
  const grandTotalMinor = subtotalMinor + extraChargesMinor;

  function addItemRow() {
    setItems((prev) => [
      ...prev,
      { key: newKey(), description: '', quantity: '1', rateRs: '' },
    ]);
  }

  function removeItemRow(key: string) {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.key !== key) : prev,
    );
  }

  function addExtraChargeRow() {
    setExtraCharges((prev) => [
      ...prev,
      { key: newKey(), description: '', amountRs: '' },
    ]);
  }

  function removeExtraChargeRow(key: string) {
    setExtraCharges((prev) => prev.filter((row) => row.key !== key));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!quotationDate) {
      setError('Please select a quotation date.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Topic / Subject must be at least 3 characters.');
      return;
    }

    const parsedItems: QuotationPayload['items'] = [];
    for (let i = 0; i < items.length; i += 1) {
      const row = items[i];
      const desc = row.description.trim();
      const qty = Number(row.quantity);
      const rate = Number(row.rateRs);
      if (!desc) {
        setError(`Item row ${i + 1}: description is required.`);
        return;
      }
      if (!Number.isInteger(qty) || qty < 1) {
        setError(`Item row ${i + 1}: quantity must be a whole number (1 or more).`);
        return;
      }
      if (!Number.isFinite(rate) || rate < 0 || row.rateRs.trim() === '') {
        setError(`Item row ${i + 1}: please enter a valid rate (Rs.).`);
        return;
      }
      parsedItems.push({ description: desc, quantity: qty, rateRs: rate });
    }

    const parsedExtras: QuotationPayload['extraCharges'] = [];
    for (let i = 0; i < extraCharges.length; i += 1) {
      const row = extraCharges[i];
      const desc = row.description.trim();
      const amount = Number(row.amountRs);
      if (!desc) {
        setError(`Extra charge row ${i + 1}: description is required.`);
        return;
      }
      if (!Number.isFinite(amount) || amount < 0 || row.amountRs.trim() === '') {
        setError(`Extra charge row ${i + 1}: please enter a valid amount (Rs.).`);
        return;
      }
      parsedExtras.push({ description: desc, amountRs: amount });
    }

    setSubmitting(true);
    try {
      const payload: QuotationPayload = {
        customerId,
        subject: subject.trim(),
        quotationDate,
        items: parsedItems,
        extraCharges: parsedExtras,
        warrantyPeriod: warrantyPeriod.trim() || undefined,
        termsAndConditions: termsAndConditions.trim() || undefined,
        status,
      };
      const saved = await onSaveRequest(payload, editingQuotation?._id);
      onSaved(saved, Boolean(editingQuotation));
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save quotation. Please try again.',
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
      aria-labelledby="quotation-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="quotation-modal-title"
              className="text-lg font-bold text-brand-navy"
            >
              {editingQuotation
                ? `Edit Quotation (${editingQuotation.quotationNumber})`
                : 'Create Quotation'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              All amounts are calculated automatically in Sri Lankan Rupees (Rs.).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-navy cursor-pointer"
            aria-label="Close quotation modal"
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
          {/* Customer Information */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-brand-bg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Customer Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <SelectField
                  id="quotation-customer"
                  label="Select Customer"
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
              </div>
              <InputField
                id="quotation-date"
                label="Quotation Date"
                type="date"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
                required
              />
            </div>

            {selectedCustomer ? (
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-brand-navy">
                  {selectedCustomer.fullName}
                </span>
                {' • '}
                {selectedCustomer.phoneDisplay || selectedCustomer.phone}
                {selectedCustomer.email ? ` • ${selectedCustomer.email}` : ''}
                {selectedCustomer.address ? ` • ${selectedCustomer.address}` : ''}
              </div>
            ) : editingQuotation ? (
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-brand-navy">
                  {editingQuotation.customerSnapshot.fullName}
                </span>
                {' • '}
                {editingQuotation.customerSnapshot.phone}
              </div>
            ) : null}
          </div>

          {/* Quotation Subject & Status */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <InputField
                id="quotation-subject"
                label="Topic / Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. QUOTATION FOR CONVERTING AN INVERTER A/C TO A NON - INVERTER"
                required
              />
            </div>
            <SelectField
              id="quotation-status"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as QuotationStatus)}
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'sent', label: 'Sent' },
                { value: 'accepted', label: 'Accepted' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'expired', label: 'Expired' },
              ]}
            />
          </div>

          {/* Quotation Item Rows */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-navy">
                Quotation Items
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={addItemRow}
              >
                Add Item Row
              </Button>
            </div>

            <div className="space-y-2.5">
              {items.map((row, idx) => {
                const lineTotalRs = formatRsNumber(
                  (itemLineTotalsMinor[idx] ?? 0) / 100,
                );
                return (
                  <div
                    key={row.key}
                    className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-5">
                      <InputField
                        id={`item-desc-${row.key}`}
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
                        placeholder="e.g. Wall Mount A/C Normal Service"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <InputField
                        id={`item-qty-${row.key}`}
                        label="Qty."
                        type="number"
                        min={1}
                        step={1}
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
                      <InputField
                        id={`item-rate-${row.key}`}
                        label="Rate (Rs.)"
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.rateRs}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, rateRs: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <p className="mb-1.5 text-xs font-medium text-brand-navy">
                        Total (Rs.)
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
                        aria-label={`Remove item row ${idx + 1}`}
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

          {/* Extra Charges */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-navy">
                Extra Charges (Optional)
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={addExtraChargeRow}
              >
                Add Extra Charge
              </Button>
            </div>

            {extraCharges.length === 0 ? (
              <p className="text-xs text-slate-500">
                No extra charges added. Click &quot;Add Extra Charge&quot; to include gas top-up, transport, or additional work.
              </p>
            ) : (
              <div className="space-y-2.5">
                {extraCharges.map((row, idx) => (
                  <div
                    key={row.key}
                    className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-7">
                      <InputField
                        id={`extra-desc-${row.key}`}
                        label="Extra Charge Description"
                        value={row.description}
                        onChange={(e) =>
                          setExtraCharges((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, description: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="e.g. Wall Mount A/C Gas Top-up"
                        required
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <InputField
                        id={`extra-amount-${row.key}`}
                        label="Extra Charge Amount (Rs.)"
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.amountRs}
                        onChange={(e) =>
                          setExtraCharges((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, amountRs: e.target.value }
                                : item,
                            ),
                          )
                        }
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeExtraChargeRow(row.key)}
                        aria-label={`Remove extra charge row ${idx + 1}`}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals Summary */}
          <div className="rounded-xl border border-brand-blue/25 bg-brand-bg p-4">
            <div className="ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>Subtotal:</span>
                <span>Rs. {formatRsNumber(subtotalMinor / 100)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Extra Charges:</span>
                <span>Rs. {formatRsNumber(extraChargesMinor / 100)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-1.5 text-base font-bold text-brand-navy">
                <span>Grand Total:</span>
                <span className="text-brand-green">
                  Rs. {formatRsNumber(grandTotalMinor / 100)}
                </span>
              </div>
            </div>
          </div>

          {/* Additional Information (Editable Warranty & Terms) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="quotation-warranty"
              label="Warranty Period"
              value={warrantyPeriod}
              onChange={(e) => setWarrantyPeriod(e.target.value)}
              placeholder="e.g. 6 Months Service Warranty (optional)"
              helperText="Editable per quotation."
            />
            <TextAreaField
              id="quotation-terms"
              label="Terms & Conditions"
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingQuotation ? 'Update Quotation' : 'Save Quotation'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
