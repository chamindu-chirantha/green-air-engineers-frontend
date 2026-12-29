import { useState, type FormEvent } from 'react';
import { CheckCircle2, UserRound } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormField';
import { PageHeader } from '../components/ui/PageHeader';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/authContextValue';

export function SettingsPage() {
  const { owner, updateProfileName } = useAuth();
  const [name, setName] = useState(owner?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await updateProfileName(name.trim());
      setSaved(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to update your profile name.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your owner profile, branding reference, and shop preferences."
        actions={<ThemeToggle showLabel />}
      />

      {/* <PlaceholderBanner message="Profile changes are saved to your owner account. Shop and reminder defaults below are preview settings." /> */}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-brand-navy">Profile Settings</h2>
              <p className="mt-0.5 text-xs text-slate-500">Update your owner display name.</p>
            </div>
          </div>

          <form className="mt-5 space-y-4" onSubmit={handleProfileSave}>
            <InputField
              id="profile-name"
              label="Profile Name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              helperText="This name appears in the dashboard header."
            />
            <InputField
              id="profile-email"
              label="Account Email"
              value={owner?.email ?? ''}
              readOnly
              helperText="Email address is used to sign in and cannot be changed here."
            />

            {error && (
              <p className="text-sm font-medium text-red-600" role="alert">
                {error}
              </p>
            )}
            {saved && (
              <p className="flex items-center gap-2 text-sm font-medium text-brand-green" role="status">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Profile name updated.
              </p>
            )}

            <div className="flex justify-end">
              <Button
                variant="primary"
                type="submit"
                loading={saving}
                disabled={!name.trim() || name.trim() === owner?.name}
              >
                Save Profile
              </Button>
            </div>
          </form>
        </section>

        {/* Official Brand Reference */}
        {/* <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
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
        </section> */}

        {/* Shop & Business Rule Defaults */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-1">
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
