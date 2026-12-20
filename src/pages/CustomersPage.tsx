import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { InputField, TextAreaField } from '../components/ui/FormField';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface UiCustomer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  registerDate: string;
  unitsCount: number;
}

interface CustomerFormState {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  registerDate: string;
}

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const INITIAL_CUSTOMERS: UiCustomer[] = [
  {
    id: 'CUST-TEMP-1',
    fullName: 'Sample Customer 1 (Placeholder)',
    phone: '+91 00000 00001',
    email: 'customer1@example.com',
    address: 'Sample Street, City',
    registerDate: '2026-12-18',
    unitsCount: 2,
  },
];

const EMPTY_FORM: CustomerFormState = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  registerDate: TODAY_ISO,
};

export function CustomersPage() {
  const [customers, setCustomers] = useState<UiCustomer[]>(INITIAL_CUSTOMERS);
  const [search, setSearch] = useState('');
  const [showLoading, setShowLoading] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<UiCustomer | null>(null);
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<UiCustomer | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

  function openAddModal() {
    setEditingCustomer(null);
    setForm({ ...EMPTY_FORM, registerDate: new Date().toISOString().slice(0, 10) });
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(customer: UiCustomer) {
    setEditingCustomer(customer);
    setForm({
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      registerDate: customer.registerDate,
    });
    setFormError(null);
    setModalOpen(true);
  }

  function handleSaveCustomer(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (!form.fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (!form.phone.trim()) {
      setFormError('Phone number is required.');
      return;
    }
    if (!form.address.trim()) {
      setFormError('Address is required.');
      return;
    }
    if (!form.registerDate) {
      setFormError('Register date is required.');
      return;
    }

    if (editingCustomer) {
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === editingCustomer.id
            ? {
                ...item,
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                email: form.email.trim(),
                address: form.address.trim(),
                registerDate: form.registerDate,
              }
            : item,
        ),
      );
    } else {
      const newCustomer: UiCustomer = {
        id: `CUST-TEMP-${Date.now()}`,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        registerDate: form.registerDate,
        unitsCount: 0,
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      setShowEmpty(false);
    }

    setModalOpen(false);
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    setCustomers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const filtered = showEmpty
    ? []
    : customers.filter((c) => {
        const q = search.toLowerCase();
        return (
          c.fullName.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      });

  const columns: TableColumn<UiCustomer>[] = [
    { key: 'fullName', header: 'Full Name', render: (row) => row.fullName },
    { key: 'phone', header: 'Phone Number', render: (row) => row.phone },
    {
      key: 'email',
      header: 'Email Address',
      render: (row) => row.email || '—',
      hideOnMobile: true,
    },
    {
      key: 'address',
      header: 'Address',
      render: (row) => row.address,
      hideOnMobile: true,
    },
    {
      key: 'registerDate',
      header: 'Register Date',
      render: (row) => row.registerDate,
      hideOnMobile: true,
    },
    {
      key: 'unitsCount',
      header: 'AC Units',
      align: 'center',
      render: (row) => row.unitsCount,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            aria-label={`Edit ${row.fullName}`}
            title="Edit customer"
            className="rounded-lg p-1.5 text-brand-blue transition-colors hover:bg-brand-blue/10 cursor-pointer"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.fullName}`}
            title="Delete customer"
            className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage single-shop customers and their contact details."
        actions={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={openAddModal}
          >
            Add Customer
          </Button>
        }
      />

      <PlaceholderBanner message="UI Preview Only — Customer add, edit, and delete updates local browser state only. Database persistence will be connected in the next phase." />

      {/* Search & UI State Preview Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            aria-label="Search customers"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-brand-navy placeholder:text-slate-400 focus:border-brand-blue focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLoading((prev) => !prev)}
          >
            {showLoading ? 'Hide Loading' : 'Preview Loading'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowEmpty((prev) => !prev)}
          >
            {showEmpty ? 'Show Customers' : 'Preview Empty'}
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        rowKey={(row) => row.id}
        loading={showLoading}
        emptyTitle="No customers found"
        emptyDescription="Add your first customer to begin tracking AC units and service history."
        emptyAction={
          <Button
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={openAddModal}
          >
            Add Customer
          </Button>
        }
      />

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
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
                  Enter the customer&apos;s contact and registration details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-navy cursor-pointer"
                aria-label="Close customer modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="mt-4 space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  id="customer-full-name"
                  label="Full Name"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  placeholder="Enter full name"
                  required
                />
                <InputField
                  id="customer-phone"
                  label="Phone Number"
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+91 98765 43210"
                  required
                />
                <InputField
                  id="customer-email"
                  label="Email Address"
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="customer@example.com"
                />
                <InputField
                  id="customer-register-date"
                  label="Register Date"
                  type="date"
                  value={form.registerDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, registerDate: e.target.value }))
                  }
                  required
                />
              </div>

              <TextAreaField
                id="customer-address"
                label="Address"
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Street, area, landmark..."
                required
              />

              <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  {editingCustomer ? 'Update Customer' : 'Save Customer'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        description={`Are you sure you want to delete ${deleteTarget?.fullName ?? 'this customer'}?`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
