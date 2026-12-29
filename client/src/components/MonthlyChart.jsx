import { formatPrice } from '../utils/format.js';

/**
 * Small CSS bar chart for the last six months.
 * Each item: { label, revenue, enrollments }.
 */
export default function MonthlyChart({
  data = [],
  valueKey = 'revenue',
  formatValue = formatPrice,
  caption = 'Last 6 months',
}) {
  const maxValue = Math.max(...data.map((item) => Number(item[valueKey]) || 0), 0);
  const hasValues = maxValue > 0;

  return (
    <div className="w-full">
      <div
        className="grid h-[200px] grid-cols-6 items-end gap-2 pt-2 sm:gap-3"
        role="img"
        aria-label={`${caption}: monthly ${valueKey === 'revenue' ? 'earnings' : valueKey}`}
      >
        {data.map((item) => {
          const value = Number(item[valueKey]) || 0;
          const height = hasValues ? Math.max((value / maxValue) * 100, 3) : 3;
          return (
            <div
              className="group flex h-full min-w-0 flex-col items-center gap-1.5"
              key={item.label}
              title={`${item.label}: ${formatValue(value)} from ${item.enrollments} ${item.enrollments === 1 ? 'enrollment' : 'enrollments'}`}
            >
              <span className="h-4 max-w-full truncate text-[0.62rem] font-semibold text-muted">
                {value > 0 ? formatValue(value) : ''}
              </span>
              <div className="relative flex w-full flex-1 items-end overflow-hidden rounded-md bg-surface-soft">
                <div
                  className={`w-full rounded-t-[5px] transition-[height,background-color] duration-300 ${
                    value === 0 ? 'bg-line' : 'bg-primary/35 group-hover:bg-primary'
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="max-w-full truncate text-[0.68rem] text-muted">{item.label}</span>
            </div>
          );
        })}
      </div>
      {!hasValues && <p className="mt-3 text-[0.78rem] text-muted">No paid enrollments in this period yet.</p>}
    </div>
  );
}
