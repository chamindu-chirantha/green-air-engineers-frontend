import { Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { InputField, SelectField } from '../components/ui/FormField';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';

interface PlaceholderAcUnit {
  id: string;
  customerName: string;
  brand: string;
  type: string;
  tonnage: string;
  location: string;
}

const TEMP_UNITS: PlaceholderAcUnit[] = [
  {
    id: 'AC-TEMP-1',
    customerName: 'Sample Customer 1 (Placeholder)',
    brand: 'Daikin',
    type: 'Split AC',
    tonnage: '1.5 Ton',
    location: 'Living Room',
  },
];

const columns: TableColumn<PlaceholderAcUnit>[] = [
  { key: 'customerName', header: 'Customer', render: (row) => row.customerName },
  { key: 'brand', header: 'Brand', render: (row) => row.brand },
  { key: 'type', header: 'Type', render: (row) => row.type },
  { key: 'tonnage', header: 'Capacity', render: (row) => row.tonnage, hideOnMobile: true },
  { key: 'location', header: 'Location', render: (row) => row.location, hideOnMobile: true },
];

export function CustomerAcUnitsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer AC Units"
        description="Track customer-owned AC machines separately from any shop-owned units."
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />}>
            Add AC Unit
          </Button>
        }
      />

      <PlaceholderBanner />

      <DataTable
        columns={columns}
        data={TEMP_UNITS}
        rowKey={(row) => row.id}
        caption="Temporary placeholder customer AC units"
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-brand-navy">
          Register Customer AC Unit (UI Layout Preview)
        </h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <SelectField
            id="unit-customer"
            label="Customer"
            required
            options={[
              { value: '', label: 'Select customer (placeholder)' },
              { value: '1', label: 'Sample Customer 1' },
            ]}
          />
          <InputField id="unit-brand" label="Brand" placeholder="e.g. Daikin, LG, Voltas" required />
          <SelectField
            id="unit-type"
            label="AC Type"
            options={[
              { value: 'split', label: 'Split AC' },
              { value: 'window', label: 'Window AC' },
              { value: 'cassette', label: 'Cassette AC' },
              { value: 'ductable', label: 'Ductable / VRF' },
            ]}
          />
          <InputField id="unit-tonnage" label="Capacity / Tonnage" placeholder="e.g. 1.5 Ton" />
          <div className="sm:col-span-2 flex justify-end">
            <Button variant="primary" type="submit">
              Save AC Unit (Preview)
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
