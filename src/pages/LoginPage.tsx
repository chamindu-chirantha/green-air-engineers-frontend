import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormField';
import { LoadingState } from '../components/ui/LoadingState';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/authContextValue';
import { ApiError } from '../lib/api';

interface LoginLocationState {
  registeredMessage?: string;
  prefillEmail?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) ?? null;
  const { owner, loading, login } = useAuth();

  const [email, setEmail] = useState(locationState?.prefillEmail ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
        <div className="w-full max-w-sm">
          <LoadingState label="Loading AC Care..." />
        </div>
      </div>
    );
  }

  if (owner) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-brand-bg px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle showLabel />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img
            src="/green-air-logo.jpg"
            alt="GREEN AIR ENGINEERS"
            className="h-40 w-auto object-contain"
          />
          <h1 className="mt-4 text-2xl font-bold text-brand-navy">
            Green Air Engineers Owner Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to manage Green Air Engineers customers, services, Reminders and billing.
          </p>
        </div>

        {locationState?.registeredMessage && !error && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-brand-green-bright/40 bg-brand-green-bright/10 px-4 py-3 text-sm text-brand-green"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{locationState.registeredMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <InputField
            id="login-email"
            label="Owner Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@greenairengineers.com"
            required
          />
          <InputField
            id="login-password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            icon={<Lock className="h-4 w-4" />}
            className="w-full"
          >
            Sign In
          </Button>
        </form>

        <div className="mt-5 space-y-2 text-center">
          <p className="text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-brand-blue hover:underline"
            >
              Register / Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
