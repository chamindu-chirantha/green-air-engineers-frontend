import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiError } from '../../lib/api';
import type {
  ConsentStatus,
  CustomerPayload,
  CustomerRecord,
  NotificationChannel,
} from '../../lib/customersApi';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextAreaField } from '../ui/FormField';

interface CustomerFormModalProps {
  open: boolean;
  editingCustomer: CustomerRecord | null;
  onClose: () => void;
  onSaved: (customer: CustomerRecord, isEdit: boolean) => void;
  onSaveRequest: (
    payload: CustomerPayload,
    editingId?: string,
  ) => Promise<CustomerRecord>;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function CustomerFormModal({
  open,
  editingCustomer,
  onClose,
  onSaved,
  onSaveRequest,
}: CustomerFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [registerDate, setRegisterDate] = useState(getTodayIso());
  const [sms, setSms] = useState(true);
  const [whatsapp, setWhatsapp] = useState(false);
  const [emailPref, setEmailPref] = useState(false);
  const [preferredChannel, setPreferredChannel] =
    useState<NotificationChannel>('sms');
  const [consentStatus, setConsentStatus] = useState<ConsentStatus>('pending');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCustomer) {
      setFullName(editingCustomer.fullName);
      setPhone(editingCustomer.phoneDisplay || editingCustomer.phone);
      setEmail(editingCustomer.email ?? '');
      setAddress(editingCustomer.address ?? '');
      setRegisterDate(
        editingCustomer.registerDate
          ? editingCustomer.registerDate.slice(0, 10)
          : getTodayIso(),
      );
      setSms(editingCustomer.notificationPreferences?.sms ?? true);
      setWhatsapp(editingCustomer.notificationPreferences?.whatsapp ?? false);
      setEmailPref(editingCustomer.notificationPreferences?.email ?? false);
      setPreferredChannel(
        editingCustomer.notificationPreferences?.preferredChannel ?? 'sms',
      );
      setConsentStatus(editingCustomer.consent?.status ?? 'pending');
    } else {
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setRegisterDate(getTodayIso());
      setSms(true);
      setWhatsapp(false);
      setEmailPref(false);
      setPreferredChannel('sms');
      setConsentStatus('pending');
    }
    setError(null);
  }, [open, editingCustomer]);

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

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: CustomerPayload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        registerDate: registerDate || undefined,
        notificationPreferences: {
          sms,
          whatsapp,
          email: emailPref,
          preferredChannel,
        },
        consentStatus,
      };
      const saved = await onSaveRequest(payload, editingCustomer?._id);
      onSaved(saved, Boolean(editingCustomer));
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save customer. Please try again.',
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
      aria-labelledby="customer-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="customer-modal-title"
              className="text-lg font-bold text-brand-navy"
            >
              {editingCustomer ? 'Edit Customer' : 'Add Customer'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter customer contact details, notification preferences, and consent.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-navy cursor-pointer"
            aria-label="Close customer modal"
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
            <InputField
              id="customer-full-name"
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              required
            />
            <InputField
              id="customer-phone"
              label="Phone Number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="077 123 4567"
              // helperText="Sri Lankan format (e.g. 077 123 4567 or +94 77 123 4567)"
              required
            />
            <InputField
              id="customer-email"
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@example.com (optional)"
            />
            <InputField
              id="customer-register-date"
              label="Register Date"
              type="date"
              value={registerDate}
              onChange={(e) => setRegisterDate(e.target.value)}
            />
          </div>

          <TextAreaField
            id="customer-address"
            label="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, area, city (optional)"
          />

          {/* Notification Preferences & Consent */}
          <div className="rounded-xl border border-slate-200 bg-brand-bg p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-navy">
              Notification Preferences &amp; Consent
            </p>
            <div className="flex flex-wrap gap-4 text-sm text-brand-navy">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sms}
                  onChange={(e) => setSms(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-green"
                />
                <span>SMS</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-green"
                />
                <span>WhatsApp</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailPref}
                  onChange={(e) => setEmailPref(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-green"
                />
                <span>Email</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                id="customer-preferred-channel"
                label="Preferred Channel"
                value={preferredChannel}
                onChange={(e) =>
                  setPreferredChannel(e.target.value as NotificationChannel)
                }
                options={[
                  { value: 'sms', label: 'SMS' },
                  { value: 'whatsapp', label: 'WhatsApp' },
                  { value: 'email', label: 'Email' },
                ]}
              />
              <SelectField
                id="customer-consent-status"
                label="Reminder Consent"
                value={consentStatus}
                onChange={(e) =>
                  setConsentStatus(e.target.value as ConsentStatus)
                }
                options={[
                  { value: 'pending', label: 'Pending' },
                  { value: 'granted', label: 'Granted' },
                  { value: 'revoked', label: 'Revoked' },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {editingCustomer ? 'Update Customer' : 'Save Customer'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
