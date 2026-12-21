import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArchiveRestore,
  ArrowLeft,
  Pencil,
  Trash2,
} from 'lucide-react';
import { CustomerFormModal } from '../components/customers/CustomerFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  deleteOrArchiveCustomer,
  getCustomerDetails,
  restoreCustomer,
  updateCustomer,
  type CustomerPayload,
  type CustomerRecord,
} from '../lib/customersApi';

export function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [linkedUnitsCount, setLinkedUnitsCount] = useState(0);
  const [linkedServicesCount, setLinkedServicesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    requireArchive: boolean;
    message?: string;
  } | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getCustomerDetails(id);
      setCustomer(res.customer);
      setLinkedUnitsCount(res.linkedUnitsCount);
      setLinkedServicesCount(res.linkedServicesCount);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load customer details.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  async function handleSaveEdit(payload: CustomerPayload): Promise<CustomerRecord> {
    if (!customer) throw new Error('Customer not loaded');
    const res = await updateCustomer(customer._id, payload);
    return res.customer;
  }

  async function handleConfirmDeleteOrArchive() {
    if (!customer || !deleteConfirm) return;
    try {
      const res = await deleteOrArchiveCustomer(
        customer._id,
        deleteConfirm.requireArchive,
      );
      if (res.action === 'conflict') {
        setDeleteConfirm({
          requireArchive: true,
          message: `${res.message} (${res.linkedUnitsCount} AC unit(s), ${res.linkedServicesCount} service record(s))`,
        });
        return;
      }
      setDeleteConfirm(null);
      if (res.action === 'deleted') {
        navigate('/customers', { replace: true });
      } else {
        setFeedback(res.message);
        void loadDetails();
      }
    } catch (err) {
      setDeleteConfirm(null);
      setError(
        err instanceof ApiError ? err.message : 'Unable to process request.',
      );
    }
  }

  async function handleRestore() {
    if (!customer) return;
    try {
      await restoreCustomer(customer._id);
      setFeedback('Customer restored to active list.');
      void loadDetails();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to restore customer.',
      );
    }
  }

  if (loading) {
    return <LoadingState label="Loading customer details..." />;
  }

  if (error || !customer) {
    return (
      <div className="space-y-4">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customers
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error || 'Customer not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/customers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Customers
      </Link>

      <PageHeader
        title={customer.fullName}
        badge={customer.isArchived ? 'Archived' : 'Active'}
        description={`Customer profile & preferences • Registered ${customer.registerDate?.slice(0, 10) ?? '—'}`}
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Pencil className="h-4 w-4" />}
              onClick={() => setEditOpen(true)}
            >
              Edit
            </Button>
            {customer.isArchived ? (
              <Button
                variant="primary"
                icon={<ArchiveRestore className="h-4 w-4" />}
                onClick={() => void handleRestore()}
              >
                Restore
              </Button>
            ) : (
              <Button
                variant="danger"
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => setDeleteConfirm({ requireArchive: false })}
              >
                Delete / Archive
              </Button>
            )}
          </>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-brand-navy">
            Contact Information
          </h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Display Phone</dt>
              <dd className="mt-0.5 font-medium text-brand-navy">
                {customer.phoneDisplay || customer.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Normalized E.164
              </dt>
              <dd className="mt-0.5 font-mono text-xs text-slate-700">
                {customer.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-0.5 text-brand-navy">{customer.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Register Date</dt>
              <dd className="mt-0.5 text-brand-navy">
                {customer.registerDate?.slice(0, 10) ?? '—'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">Address</dt>
              <dd className="mt-0.5 text-brand-navy">
                {customer.address || '—'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-brand-navy">
            Notification Preferences &amp; Consent
          </h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Enabled Channels
              </dt>
              <dd className="mt-0.5 text-brand-navy">
                {[
                  customer.notificationPreferences?.sms && 'SMS',
                  customer.notificationPreferences?.whatsapp && 'WhatsApp',
                  customer.notificationPreferences?.email && 'Email',
                ]
                  .filter(Boolean)
                  .join(', ') || 'None'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Preferred Channel
              </dt>
              <dd className="mt-0.5 uppercase font-medium text-brand-navy">
                {customer.notificationPreferences?.preferredChannel ?? 'sms'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Consent Status
              </dt>
              <dd className="mt-0.5 capitalize font-semibold text-brand-green">
                {customer.consent?.status ?? 'pending'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Consent Timestamp
              </dt>
              <dd className="mt-0.5 text-xs text-slate-600">
                {customer.consent?.grantedAt
                  ? `Granted: ${new Date(customer.consent.grantedAt).toLocaleString()}`
                  : customer.consent?.revokedAt
                    ? `Revoked: ${new Date(customer.consent.revokedAt).toLocaleString()}`
                    : 'Not recorded'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Linked AC Units
              </dt>
              <dd className="mt-0.5 font-semibold text-brand-navy">
                {linkedUnitsCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Linked Service Records
              </dt>
              <dd className="mt-0.5 font-semibold text-brand-navy">
                {linkedServicesCount}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <CustomerFormModal
        open={editOpen}
        editingCustomer={customer}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setCustomer(updated);
          setFeedback('Customer updated successfully.');
        }}
        onSaveRequest={handleSaveEdit}
      />

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={
          deleteConfirm?.requireArchive
            ? 'Archive Customer Instead'
            : 'Delete Customer'
        }
        description={
          deleteConfirm?.requireArchive
            ? (deleteConfirm.message ??
              'This customer has linked records. Archive instead?')
            : `Delete ${customer.fullName}? If linked AC units or service records exist, you will be prompted to archive instead.`
        }
        confirmLabel={
          deleteConfirm?.requireArchive ? 'Archive Customer' : 'Delete'
        }
        tone={deleteConfirm?.requireArchive ? 'primary' : 'danger'}
        onConfirm={() => void handleConfirmDeleteOrArchive()}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
