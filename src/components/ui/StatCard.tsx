import type { ReactNode } from 'react';

export type StatTone = 'green' | 'blue' | 'navy' | 'amber';

interface StatCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  icon?: ReactNode;
  tone?: StatTone;
  loading?: boolean;
}

const toneIconClasses: Record<StatTone, string> = {
  green: 'bg-[#087A3D]/10 text-[#087A3D]',
  blue: 'bg-[#087DB5]/10 text-[#087DB5]',
  navy: 'bg-[#123F70]/10 text-[#123F70]',
  amber: 'bg-amber-100 text-amber-700',
};

export function StatCard({
  label,
  value,
  helperText,
  icon,
  tone = 'blue',
  loading = false,
}: StatCardProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs animate-pulse">
        <div className="flex items-start justify-between">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="h-10 w-10 rounded-lg bg-slate-200" />
        </div>
        <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
        <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneIconClasses[tone]}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-brand-navy">{value}</p>
      {helperText && (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
}
