import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormField';
import { LoadingState } from '../components/ui/LoadingState';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/authContextValue';
import { ApiError } from '../lib/api';

export function SetupOwnerPage() {
  const navigate = useNavigate();
  const { owner, loading, registerFirstOwner } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
        <div className="w-full max-w-sm">
          <LoadingState label="Checking setup status..." />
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

    if (name.trim().length < 2) {
      setError('User name must be at least 2 characters long.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter an owner email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerFirstOwner(name.trim(), email.trim(), password);
      navigate('/login', {
        replace: true,
        state: {
          registeredMessage:
            'Owner account registered successfully. Please sign in to continue.',
          prefillEmail: email.trim(),
        },
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to create the owner account.',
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
            Create Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign up for Green Air Engineers, then sign in with your email and password.
          </p>
        </div>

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
            id="setup-name"
            label="User Name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            required
          />
          <InputField
            id="setup-email"
            label="Owner Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@greenairengineers.com"
            required
          />
          <InputField
            id="setup-password"
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            helperText="Use a strong password of at least 8 characters."
            required
          />
          <InputField
            id="setup-confirm-password"
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            icon={<ShieldCheck className="h-4 w-4" />}
            className="w-full"
          >
            Sign Up
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-blue hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
