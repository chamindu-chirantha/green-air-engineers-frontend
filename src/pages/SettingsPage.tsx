import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormField';
import { PageHeader } from '../components/ui/PageHeader';
import { PlaceholderBanner } from '../components/ui/PlaceholderBanner';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Single-shop owner configuration, branding reference, and default service reminder intervals."
        actions={<ThemeToggle showLabel />}
      />

      <PlaceholderBanner />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Official Brand Reference */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-brand-navy">
            Official Brand Identity
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Logo is displayed at its original aspect ratio without distortion or recoloring.
          </p>
          <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-brand-bg p-6">
            <img
              src="/green-air-logo.jpg"
              alt="GREEN AIR ENGINEERS official logo"
              className="h-32 w-auto object-contain"
            />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-medium">
            <div className="rounded-lg border border-slate-200 p-2">
              <div className="mx-auto mb-1 h-4 w-4 rounded-full bg-brand-green" />
              #087A3D
            </div>
            <div className="rounded-lg border border-slate-200 p-2">
              <div className="mx-auto mb-1 h-4 w-4 rounded-full bg-brand-blue" />
              #087DB5
            </div>
            <div className="rounded-lg border border-slate-200 p-2">
              <div className="mx-auto mb-1 h-4 w-4 rounded-full bg-brand-navy" />
              #123F70
            </div>
          </div>
        </section>

        {/* Shop & Business Rule Defaults */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-base font-semibold text-brand-navy">
            Shop & Reminder Defaults (Preview)
          </h2>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => e.preventDefault()}
          >
            <InputField
              id="shop-name"
              label="Business Name"
              defaultValue="GREEN AIR ENGINEERS"
            />
            <InputField
              id="owner-role"
              label="System Access"
              defaultValue="Single Shop Owner Only"
              disabled
            />
            <InputField
              id="next-service-months"
              label="Default Next Service Interval (Months)"
              type="number"
              defaultValue="4"
              helperText="Suggested automatically when saving a service record."
            />
            <InputField
              id="reminder-days"
              label="Reminder Lead Time (Days Before)"
              type="number"
              defaultValue="3"
              helperText="Triggers in-app dashboard alert 3 days prior."
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button variant="primary" type="submit">
                Save Settings (Preview)
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
