import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Play,
  RotateCw,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  dismissReminder,
  getReminderLogs,
  listReminders,
  processDueRemindersNow,
  retryReminder,
  type NotificationLogRecord,
  type ReminderCategory,
  type ReminderRecord,
} from '../lib/remindersApi';

const CATEGORY_TABS: Array<{ key: ReminderCategory; label: string }> = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'sent', label: 'Sent' },
  { key: 'failed', label: 'Failed' },
  { key: 'all', label: 'All' },
];

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-[#087DB5]/10 text-[#087DB5]',
  sent: 'bg-[#39A935]/15 text-[#087A3D]',
  failed: 'bg-red-100 text-red-700',
  dismissed: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

const CHANNEL_LABEL: Record<string, string> = {
  in_app: 'In-App Alert',
  sms: 'SMS',
  email: 'Email',
  whatsapp: 'WhatsApp',
};

export function RemindersPage() {
  const [category, setCategory] = useState<ReminderCategory>('upcoming');
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [logsModalOpen, setLogsModalOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [selectedLogs, setSelectedLogs] = useState<NotificationLogRecord[]>([]);

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listReminders({ category, page, limit: 10 });
      setReminders(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load reminders.',
      );
    } finally {
      setLoading(false);
    }
  }, [category, page]);

  useEffect(() => {
    void fetchReminders();
  }, [fetchReminders]);

  async function handleProcessDue() {
    setProcessing(true);
    setError(null);
    try {
      const res = await processDueRemindersNow();
      setFeedback(
        `Processed ${res.processed} due reminder(s): ${res.sent} sent, ${res.failed} failed.`,
      );
      void fetchReminders();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to process due reminders.',
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleRetry(id: string) {
    setError(null);
    try {
      const res = await retryReminder(id);
      setFeedback(`Retry completed with status: ${res.outcome.status}.`);
      void fetchReminders();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to retry reminder.',
      );
    }
  }

  async function handleDismiss(id: string) {
    setError(null);
    try {
      await dismissReminder(id);
      setFeedback('Reminder dismissed.');
      void fetchReminders();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to dismiss reminder.',
      );
    }
  }

  async function handleViewLogs(id: string) {
    setLogsModalOpen(true);
    setLogsLoading(true);
    try {
      const res = await getReminderLogs(id);
      setSelectedLogs(res.logs);
    } catch {
      setSelectedLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }

  const columns: TableColumn<ReminderRecord>[] = [
    {
      key: 'dueDate',
      header: 'Due Date (-3d)',
      render: (row) => (
        <span className="font-semibold text-brand-navy">
          {row.dueDate.slice(0, 10)}
        </span>
      ),
    },
    {
      key: 'nextServiceDate',
      header: 'Next Service',
      hideOnMobile: true,
      render: (row) => row.nextServiceDate.slice(0, 10),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) =>
        !row.customer ? (
          '—'
        ) : typeof row.customer === 'string' ? (
          row.customer
        ) : (
          <Link
            to={`/customers/${row.customer._id}`}
            className="font-medium text-brand-navy hover:text-brand-blue hover:underline"
          >
            {row.customer.fullName}
          </Link>
        ),
    },
    {
      key: 'acUnit',
      header: 'AC Unit',
      hideOnMobile: true,
      render: (row) => {
        if (!row.customerACUnit) return '—';
        if (typeof row.customerACUnit === 'string') return row.customerACUnit;
        return `${row.customerACUnit.brand} ${row.customerACUnit.modelName}`;
      },
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (row) => CHANNEL_LABEL[row.channel] ?? row.channel,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
              STATUS_BADGE[row.status] ?? 'bg-slate-100 text-slate-700'
            }`}
          >
            <Bell className="h-3 w-3" aria-hidden="true" />
            {row.status}
          </span>
          {row.attempts > 0 && (
            <span className="ml-1.5 text-[11px] text-slate-500">
              ({row.attempts} try)
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          {(row.status === 'failed' || row.status === 'pending') && (
            <button
              type="button"
              onClick={() => void handleRetry(row._id)}
              title="Send / Retry now"
              aria-label="Send or retry reminder"
              className="rounded-lg p-1.5 text-brand-blue hover:bg-brand-blue/10 cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          )}
          {row.status !== 'dismissed' && row.status !== 'cancelled' && (
            <button
              type="button"
              onClick={() => void handleDismiss(row._id)}
              title="Dismiss reminder"
              aria-label="Dismiss reminder"
              className="rounded-lg p-1.5 text-brand-green hover:bg-brand-green/10 cursor-pointer"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleViewLogs(row._id)}
            title="View delivery logs"
            aria-label="View delivery logs"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <History className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reminders"
        description="Automated 3-day pre-service reminders (Asia/Colombo). Respects customer consent and channel preferences."
        actions={
          <Button
            variant="primary"
            icon={<Play className="h-4 w-4" />}
            loading={processing}
            onClick={() => void handleProcessDue()}
          >
            Process Due Now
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

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => (
          <Button
            key={tab.key}
            variant={category === tab.key ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setCategory(tab.key);
              setPage(1);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={reminders}
        rowKey={(row) => row._id}
        loading={loading}
        emptyTitle={`No ${category} reminders`}
        emptyDescription="Reminders are scheduled automatically 3 calendar days before each service record's next service date."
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

      {/* Delivery Logs Modal */}
      {logsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setLogsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-brand-navy">
                Notification Attempt Logs
              </h2>
              <button
                type="button"
                onClick={() => setLogsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close logs modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto text-xs">
              {logsLoading ? (
                <p className="text-slate-500">Loading logs...</p>
              ) : selectedLogs.length === 0 ? (
                <p className="text-slate-500">
                  No delivery attempts recorded yet.
                </p>
              ) : (
                selectedLogs.map((log) => (
                  <div
                    key={log._id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold uppercase text-brand-navy">
                        {log.channel} — {log.status}
                      </span>
                      <span className="text-slate-500">
                        {new Date(log.attemptTime).toLocaleString()}
                      </span>
                    </div>
                    {log.providerMessageId && (
                      <p className="mt-1 font-mono text-[11px] text-slate-600">
                        Provider ID: {log.providerMessageId}
                      </p>
                    )}
                    {log.errorDetails && (
                      <p className="mt-1 text-red-600">{log.errorDetails}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
