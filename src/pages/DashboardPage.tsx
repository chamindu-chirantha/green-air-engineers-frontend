import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AirVent,
  Bell,
  FileText,
  Plus,
  Users,
  Wrench,
} from 'lucide-react';
import { CustomerFormModal } from '../components/customers/CustomerFormModal';
import { Button } from '../components/ui/Button';
import { BarChart, DonutChart } from '../components/ui/Charts';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { listAcUnits } from '../lib/acUnitsApi';
import {
  createCustomer,
  listCustomers,
  type CustomerPayload,
  type CustomerRecord,
} from '../lib/customersApi';
import { formatRsFromMinorUnits } from '../lib/quotationsApi';
import {
  dismissReminder,
  getDashboardAlerts,
  listReminders,
  retryReminder,
  type ReminderRecord,
} from '../lib/remindersApi';
import {
  getReportsSummary,
  type ReportsSummaryResponse,
} from '../lib/reportsApi';
import {
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  listServices,
  type ServiceRecordItem,
} from '../lib/servicesApi';

const STATUS_BADGE: Record<string, string> = {
  completed: 'bg-[#39A935]/15 text-[#087A3D]',
  scheduled: 'bg-[#087DB5]/10 text-[#087DB5]',
  in_progress: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export function DashboardPage() {
  const [totalCustomers, setTotalCustomers] = useState<number | null>(null);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [customerCountError, setCustomerCountError] = useState<string | null>(
    null,
  );

  const [totalAcUnits, setTotalAcUnits] = useState<number | null>(null);
  const [loadingAcUnits, setLoadingAcUnits] = useState(true);
  const [acUnitCountError, setAcUnitCountError] = useState<string | null>(null);

  const [servicesThisMonth, setServicesThisMonth] = useState<number | null>(
    null,
  );
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesCountError, setServicesCountError] = useState<string | null>(
    null,
  );

  const [pendingInvoicesCount, setPendingInvoicesCount] = useState<number | null>(
    null,
  );
  const [pendingInvoicesAmount, setPendingInvoicesAmount] = useState<number>(0);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [invoicesError, setInvoicesError] = useState<string | null>(null);

  const [recentServices, setRecentServices] = useState<ServiceRecordItem[]>([]);
  const [loadingRecentServices, setLoadingRecentServices] = useState(true);
  const [reportsSummary, setReportsSummary] =
    useState<ReportsSummaryResponse | null>(null);
  const [dashboardAlerts, setDashboardAlerts] = useState<ReminderRecord[]>([]);
  const [allReminders, setAllReminders] = useState<ReminderRecord[]>([]);
  const [loadingReminders, setLoadingReminders] = useState(true);

  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoadingCustomers(true);
    setLoadingAcUnits(true);
    setLoadingServices(true);
    setLoadingInvoices(true);
    setLoadingRecentServices(true);
    setLoadingReminders(true);

    setCustomerCountError(null);
    setAcUnitCountError(null);
    setServicesCountError(null);
    setInvoicesError(null);

    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const mm = String(monthIndex + 1).padStart(2, '0');
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const fromDate = `${year}-${mm}-01`;
    const toDate = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;

    const [
      customersResult,
      acUnitsResult,
      monthServicesResult,
      recentServicesResult,
      reportsResult,
      alertsResult,
      allRemindersResult,
    ] = await Promise.allSettled([
      listCustomers({ page: 1, limit: 1 }),
      listAcUnits({ page: 1, limit: 1 }),
      listServices({ fromDate, toDate, page: 1, limit: 1 }),
      listServices({ page: 1, limit: 5 }),
      getReportsSummary({}),
      getDashboardAlerts(),
      listReminders({ category: 'all', page: 1, limit: 20 }),
    ]);

    if (customersResult.status === 'fulfilled') {
      setTotalCustomers(customersResult.value.pagination.totalItems);
    } else {
      setCustomerCountError('Unable to load customer count');
    }

    if (acUnitsResult.status === 'fulfilled') {
      setTotalAcUnits(acUnitsResult.value.pagination.totalItems);
    } else {
      setAcUnitCountError('Unable to load AC unit count');
    }

    if (monthServicesResult.status === 'fulfilled') {
      setServicesThisMonth(monthServicesResult.value.pagination.totalItems);
    } else {
      setServicesCountError('Unable to load service count');
    }

    if (recentServicesResult.status === 'fulfilled') {
      setRecentServices(recentServicesResult.value.items);
    }

    if (reportsResult.status === 'fulfilled') {
      setReportsSummary(reportsResult.value);
      setPendingInvoicesCount(
        reportsResult.value.summary.upcomingPaymentInvoicesCount,
      );
      setPendingInvoicesAmount(
        reportsResult.value.summary.upcomingPaymentAmount,
      );
    } else {
      setInvoicesError('Unable to load pending invoices');
    }

    if (alertsResult.status === 'fulfilled') {
      setDashboardAlerts(alertsResult.value.alerts);
    }

    if (allRemindersResult.status === 'fulfilled') {
      setAllReminders(allRemindersResult.value.items);
    }

    setLoadingCustomers(false);
    setLoadingAcUnits(false);
    setLoadingServices(false);
    setLoadingInvoices(false);
    setLoadingRecentServices(false);
    setLoadingReminders(false);
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  async function handleAddCustomer(
    payload: CustomerPayload,
  ): Promise<CustomerRecord> {
    const res = await createCustomer(payload);
    return res.customer;
  }

  function handleCustomerSaved(customer: CustomerRecord) {
    setFeedback(`Customer "${customer.fullName}" added successfully.`);
    void loadDashboardData();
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
      key: 'unit',
      header: 'AC Unit',
      hideOnMobile: true,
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
      key: 'status',
      header: 'Status',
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
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of GREEN AIR ENGINEERS customers, AC units, services, and upcoming 3-day reminders."
        actions={
          <>
            <Link to="/services">
              <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
                New Service
              </Button>
            </Link>
            <Button
              variant="secondary"
              icon={<Users className="h-4 w-4" />}
              onClick={() => setAddCustomerOpen(true)}
            >
              Add Customer
            </Button>
          </>
        }
      />

      {feedback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-green-bright/40 bg-brand-green-bright/10 px-4 py-3 text-sm font-medium text-brand-green"
        >
          <span>{feedback}</span>
          <Link to="/customers" className="text-brand-blue hover:underline">
            View Customers
          </Link>
        </div>
      )}

      {/* 3-day reminder in-app owner alert */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-brand-green-bright/40 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-green-bright/15 text-brand-green">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-navy">
              {dashboardAlerts.length > 0
                ? `${dashboardAlerts.length} Due Service Reminder${dashboardAlerts.length === 1 ? '' : 's'} (3-Day Alert)`
                : 'No Due Service Reminders Today'}
            </p>
            {dashboardAlerts.length > 0 ? (
              <ul className="mt-1 space-y-1 text-xs text-slate-600">
                {dashboardAlerts.map((alert) => {
                  const custName = !alert.customer
                    ? 'Deleted Customer'
                    : typeof alert.customer === 'string'
                      ? alert.customer
                      : alert.customer.fullName;
                  const unitName =
                    alert.customerACUnit &&
                    typeof alert.customerACUnit !== 'string'
                      ? `${alert.customerACUnit.brand} ${alert.customerACUnit.modelName}`
                      : 'AC Unit';
                  return (
                    <li key={alert._id} className="flex items-center gap-2">
                      <span>
                        <strong className="text-brand-navy">{custName}</strong> —{' '}
                        {unitName} (Next service:{' '}
                        {alert.nextServiceDate.slice(0, 10)})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void dismissReminder(alert._id).then(() =>
                            setDashboardAlerts((prev) =>
                              prev.filter((a) => a._id !== alert._id),
                            ),
                          )
                        }
                        className="text-[11px] font-medium text-brand-blue hover:underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-slate-600">
                Customers with a next service date 3 days away will appear here automatically.
              </p>
            )}
          </div>
        </div>
        <Link to="/reminders" className="shrink-0">
          <Button variant="outline" size="sm">
            View Reminders
          </Button>
        </Link>
      </div>

      {/* Statistic Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Customers"
          value={customerCountError ? '—' : (totalCustomers ?? 0)}
          helperText={
            customerCountError
              ? customerCountError
              : 'Active registered customers'
          }
          icon={<Users className="h-5 w-5" />}
          tone="blue"
          loading={loadingCustomers}
        />
        <StatCard
          label="Customer AC Units"
          value={acUnitCountError ? '—' : (totalAcUnits ?? 0)}
          helperText={
            acUnitCountError
              ? acUnitCountError
              : 'Active customer-owned AC units'
          }
          icon={<AirVent className="h-5 w-5" />}
          tone="navy"
          loading={loadingAcUnits}
        />
        <StatCard
          label="Services This Month"
          value={servicesCountError ? '—' : (servicesThisMonth ?? 0)}
          helperText={
            servicesCountError
              ? servicesCountError
              : 'Logged in the current month'
          }
          icon={<Wrench className="h-5 w-5" />}
          tone="green"
          loading={loadingServices}
        />
        <StatCard
          label="Pending Invoices"
          value={invoicesError ? '—' : (pendingInvoicesCount ?? 0)}
          helperText={
            invoicesError
              ? invoicesError
              : `Rs. ${formatRsFromMinorUnits(pendingInvoicesAmount)} awaiting payment`
          }
          icon={<FileText className="h-5 w-5" />}
          tone="amber"
          loading={loadingInvoices}
        />
      </div>

      {/* Overview Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <BarChart
          title="Monthly Invoiced Revenue"
          subtitle="Billed amount (Rs.) over recent months"
          barColor="#087A3D"
          data={(reportsSummary?.charts?.monthlyTrend ?? []).map((m) => ({
            label: `${m.label} (${m.servicesCount} svc)`,
            value: m.invoicedMinor,
            displayValue: `Rs. ${formatRsFromMinorUnits(m.invoicedMinor)}`,
          }))}
        />

        <DonutChart
          title="Invoice Payment Status"
          subtitle="Paid vs Upcoming Payment invoices"
          centerLabel="Invoices"
          segments={[
            {
              label: 'Paid',
              value: reportsSummary?.summary.paidInvoicesCount ?? 0,
              color: '#087A3D',
            },
            {
              label: 'Upcoming Payment',
              value:
                reportsSummary?.summary.upcomingPaymentInvoicesCount ?? 0,
              color: '#f59e0b',
            },
          ]}
        />

        <DonutChart
          title="Services by Type"
          subtitle="Distribution across service categories"
          centerLabel="Services"
          segments={(reportsSummary?.charts?.serviceTypes ?? []).map(
            (st, idx) => {
              const colors = [
                '#087A3D',
                '#087DB5',
                '#39A935',
                '#123F70',
                '#f59e0b',
                '#64748b',
              ];
              return {
                label: SERVICE_TYPE_LABELS[st.type] ?? st.type,
                value: st.count,
                color: colors[idx % colors.length],
              };
            },
          )}
        />
      </div>

      {/* Recent Services Table */}
      <section className="space-y-3" aria-labelledby="recent-services-heading">
        <div className="flex items-center justify-between">
          <h2
            id="recent-services-heading"
            className="text-lg font-semibold text-brand-navy"
          >
            Recent Services
          </h2>
          <Link
            to="/services"
            className="text-sm font-medium text-brand-blue hover:underline"
          >
            View all
          </Link>
        </div>
        <DataTable
          columns={columns}
          data={recentServices}
          rowKey={(row) => row._id}
          loading={loadingRecentServices}
          emptyTitle="No recent services"
          emptyDescription="Log a service or repair record to see recent activity here."
          emptyAction={
            <Link to="/services">
              <Button variant="primary" size="sm" icon={<Plus className="h-4 w-4" />}>
                Log Service
              </Button>
            </Link>
          }
          caption="Recent AC service records"
        />
      </section>

      {/* All Reminders Overview Table */}
      <section className="space-y-3" aria-labelledby="all-reminders-heading">
        <div className="flex items-center justify-between">
          <h2
            id="all-reminders-heading"
            className="text-lg font-semibold text-brand-navy"
          >
            All Reminders
          </h2>
          <Link
            to="/reminders"
            className="text-sm font-medium text-brand-blue hover:underline"
          >
            Manage reminders
          </Link>
        </div>
        <DataTable<ReminderRecord>
          columns={[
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
              key: 'customer',
              header: 'Customer',
              render: (row) =>
                !row.customer
                  ? '—'
                  : typeof row.customer === 'string'
                    ? row.customer
                    : row.customer.fullName,
            },
            {
              key: 'acUnit',
              header: 'AC Unit',
              hideOnMobile: true,
              render: (row) =>
                row.customerACUnit && typeof row.customerACUnit !== 'string'
                  ? `${row.customerACUnit.brand} ${row.customerACUnit.modelName}`
                  : '—',
            },
            {
              key: 'channel',
              header: 'Channel',
              render: (row) =>
                row.channel === 'in_app'
                  ? 'In-App'
                  : row.channel.toUpperCase(),
            },
            {
              key: 'status',
              header: 'Status',
              render: (row) => (
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    row.status === 'sent'
                      ? 'bg-brand-green-bright/15 text-brand-green'
                      : row.status === 'failed'
                        ? 'bg-red-100 text-red-700'
                        : row.status === 'pending'
                          ? 'bg-brand-blue/10 text-brand-blue'
                          : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {row.status}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (row) =>
                row.status === 'failed' || row.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={() =>
                      void retryReminder(row._id).then(() =>
                        void loadDashboardData(),
                      )
                    }
                    className="text-xs font-medium text-brand-blue hover:underline cursor-pointer"
                  >
                    Retry / Send
                  </button>
                ) : (
                  '—'
                ),
            },
          ]}
          data={allReminders}
          rowKey={(row) => row._id}
          loading={loadingReminders}
          emptyTitle="No reminders scheduled yet"
          emptyDescription="Reminders appear here automatically when service records are saved."
          caption="All scheduled and sent reminders"
        />
      </section>

      <CustomerFormModal
        open={addCustomerOpen}
        editingCustomer={null}
        onClose={() => setAddCustomerOpen(false)}
        onSaved={(saved) => handleCustomerSaved(saved)}
        onSaveRequest={(payload) => handleAddCustomer(payload)}
      />
    </div>
  );
}
