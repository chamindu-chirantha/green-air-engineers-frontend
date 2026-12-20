import { Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { InputField, SelectField, TextAreaField } from '../components/ui/FormField';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface PlaceholderService {
  id: string;
  customer: string;
  acUnit: string;
  serviceDate: string;
  nextServiceDate: string;
  notes: string;
}

const TEMP_SERVICES: PlaceholderService[] = [
  {
    id: 'SRV-TEMP-1',
    customer: 'Sample Customer 1 (Placeholder)',
    acUnit: 'Split AC 1.5 Ton',
    serviceDate: '2026-12-18',
    nextServiceDate: '2027-04-18',
    notes: 'Jet wash & gas pressure check',
  },
];

const columns: TableColumn<PlaceholderService>[] = [
  { key: 'customer', header: 'Customer', render: (row) => row.customer },
  { key: 'acUnit', header: 'AC Unit', render: (row) => row.acUnit },
  { key: 'serviceDate', header: 'Service Date', render: (row) => row.serviceDate },
  {
    key: 'nextServiceDate',
    header: 'Next Service (+4 mo)',
    render: (row) => row.nextServiceDate,
    hideOnMobile: true,
  },
  { key: 'notes', header: 'Notes', render: (row) => row.notes, hideOnMobile: true },
];

export function ServicesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="Log AC servicing & repairs. Next service date defaults to 4 calendar months after the service date."
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
            Log Service
          </Button>
        }
      />

      <PlaceholderBanner />

      <DataTable
        columns={columns}
        data={TEMP_SERVICES}
        rowKey={(row) => row.id}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-navy">
          Service Record Form (UI Layout Preview)
        </h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <SelectField
            id="service-unit"
            label="Customer & AC Unit"
            required
            options={[
              { value: '', label: 'Select AC unit (placeholder)' },
              { value: '1', label: 'Sample Customer 1 — Split AC 1.5 Ton' },
            ]}
          />
          <InputField id="service-date" label="Service Date" type="date" required />
          <InputField
            id="next-service-date"
            label="Next Service Date"
            type="date"
            helperText="Auto-suggested 4 calendar months after service date (editable by owner)."
          />
          <InputField id="service-charge" label="Service Charge" placeholder="0.00" />
          <div className="sm:col-span-2">
            <TextAreaField
              id="service-notes"
              label="Work Performed / Notes"
              placeholder="Filter cleaning, coil wash, gas top-up..."
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button variant="primary" type="submit">
              Save Service Record (Preview)
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
