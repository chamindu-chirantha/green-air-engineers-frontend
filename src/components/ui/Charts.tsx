export interface BarChartDatum {
  label: string;
  value: number;
  displayValue?: string;
}

interface BarChartProps {
  title: string;
  subtitle?: string;
  data: BarChartDatum[];
  barColor?: string;
  emptyMessage?: string;
}

export function BarChart({
  title,
  subtitle,
  data,
  barColor = '#087DB5',
  emptyMessage = 'No data available for this period.',
}: BarChartProps) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#123F70]">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-3">
          {data.map((item) => {
            const pct = Math.max(2, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#123F70]">
                    {item.label}
                  </span>
                  <span className="font-semibold text-slate-700">
                    {item.displayValue ?? item.value}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${item.value === 0 ? 0 : pct}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface DonutChartSegment {
  label: string;
  value: number;
  color: string;
  displayValue?: string;
}

interface DonutChartProps {
  title: string;
  subtitle?: string;
  segments: DonutChartSegment[];
  centerLabel?: string;
  emptyMessage?: string;
}

export function DonutChart({
  title,
  subtitle,
  segments,
  centerLabel,
  emptyMessage = 'No data available.',
}: DonutChartProps) {
  const nonZero = segments.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const arcs = nonZero.reduce<
    Array<{
      label: string;
      color: string;
      dashLength: number;
      dashOffset: number;
    }>
  >((acc, seg) => {
    const prevUsed = acc.reduce((sum, item) => sum + item.dashLength, 0);
    const dashLength = (seg.value / total) * circumference;
    acc.push({
      label: seg.label,
      color: seg.color,
      dashLength,
      dashOffset: -prevUsed,
    });
    return acc;
  }, []);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#123F70]">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="18"
              />
              {arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="18"
                  strokeDasharray={`${arc.dashLength} ${circumference}`}
                  strokeDashoffset={arc.dashOffset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-lg font-bold text-[#123F70]">{total}</span>
              {centerLabel && (
                <span className="text-[11px] text-slate-500">
                  {centerLabel}
                </span>
              )}
            </div>
          </div>

          <ul className="w-full space-y-2 text-xs">
            {segments.map((seg) => {
              const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
              return (
                <li
                  key={seg.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2 text-[#123F70]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </span>
                  <span className="font-semibold text-slate-700">
                    {seg.displayValue ?? seg.value} ({pct}%)
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
