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
import { listServices } from '../lib/servicesApi';

interface PlaceholderServiceRow {
  id: string;
  customer: string;
  unit: string;
  serviceDate: string;
  nextServiceDate: string;
  status: string;
}

const TEMP_RECENT_SERVICES: PlaceholderServiceRow[] = [
  {
    id: 'TEMP-01',
    customer: 'Sample Customer A (Placeholder)',
    unit: 'Split AC 1.5 Ton',
    serviceDate: '2026-12-15',
    nextServiceDate: '2027-04-15 (+4 mo)',
    status: 'Scheduled',
  },
  {
    id: 'TEMP-02',
    customer: 'Sample Customer B (Placeholder)',
    unit: 'Cassette AC 2.0 Ton',
    serviceDate: '2026-12-18',
    nextServiceDate: '2027-04-18 (+4 mo)',
    status: 'Completed',
  },
];

const columns: TableColumn<PlaceholderServiceRow>[] = [
  { key: 'customer', header: 'Customer', render: (row) => row.customer },
  { key: 'unit', header: 'AC Unit', render: (row) => row.unit, hideOnMobile: true },
  { key: 'serviceDate', header: 'Service Date', render: (row) => row.serviceDate },
  {
    key: 'nextServiceDate',
    header: 'Next Service',
    render: (row) => row.nextServiceDate,
    hideOnMobile: true,
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <span className="inline-flex rounded-full bg-brand-green-bright/15 px-2.5 py-0.5 text-xs font-semibold text-brand-green">
        {row.status}
      </span>
    ),
  },
];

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
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadCustomerSummary = useCallback(async () => {
    setLoadingCustomers(true);
    setLoadingAcUnits(true);
    setLoadingServices(true);
    setCustomerCountError(null);
    setAcUnitCountError(null);
    setServicesCountError(null);

    const now = new Date();
    const year = now.getFullYear();
    const monthIndex = now.getMonth();
    const mm = String(monthIndex + 1).padStart(2, '0');
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const fromDate = `${year}-${mm}-01`;
    const toDate = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;

    const [customersResult, acUnitsResult, servicesResult] =
      await Promise.allSettled([
        listCustomers({ page: 1, limit: 1 }),
        listAcUnits({ page: 1, limit: 1 }),
        listServices({ fromDate, toDate, page: 1, limit: 1 }),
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

    if (servicesResult.status === 'fulfilled') {
      setServicesThisMonth(servicesResult.value.pagination.totalItems);
    } else {
      setServicesCountError('Unable to load service count');
    }

    setLoadingCustomers(false);
    setLoadingAcUnits(false);
    setLoadingServices(false);
  }, []);

  useEffect(() => {
    void loadCustomerSummary();
  }, [loadCustomerSummary]);

  async function handleAddCustomer(
    payload: CustomerPayload,
  ): Promise<CustomerRecord> {
    const res = await createCustomer(payload);
    return res.customer;
  }

  function handleCustomerSaved(customer: CustomerRecord) {
    setFeedback(`Customer "${customer.fullName}" added successfully.`);
    void loadCustomerSummary();
  }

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

      {/* 3-day reminder in-app alert preview */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-brand-green-bright/40 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-green-bright/15 text-brand-green">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-navy">
              3-Day Service Reminder Alert (Placeholder Preview)
            </p>
            <p className="text-xs text-slate-600">
              In later phases, customers with a next service date 3 days away will appear here automatically.
            </p>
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
          value="—"
          helperText="PDF invoices & quotations"
          icon={<FileText className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      {/* Recent Services Table Preview */}
      <section className="space-y-3" aria-labelledby="recent-services-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-services-heading" className="text-lg font-semibold text-brand-navy">
            Recent Services (Temporary UI Sample)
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
          data={TEMP_RECENT_SERVICES}
          rowKey={(row) => row.id}
          caption="Temporary placeholder recent services"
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
