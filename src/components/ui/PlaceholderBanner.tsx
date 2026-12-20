import { Info } from 'lucide-react';

interface PlaceholderBannerProps {
  message?: string;
}

export function PlaceholderBanner({
  message = 'Phase 2 UI Preview — Temporary placeholder layout only. No database or authentication is connected yet.',
}: PlaceholderBannerProps) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-brand-blue/25 bg-brand-blue/5 px-4 py-3 text-sm text-brand-navy"
      role="note"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
