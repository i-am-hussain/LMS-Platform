const SIZES = {
  md: 'size-7',
  lg: 'size-10',
};

export function Spinner({ size = 'md', label = 'Loading' }) {
  return (
    <span
      className={`inline-block animate-[spin_0.75s_linear_infinite] rounded-full border-[3px] ${SIZES[size] || SIZES.md}`}
      style={{ borderColor: 'var(--line)', borderTopColor: 'var(--primary)' }}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3.5 px-5 py-10 text-[0.86rem] text-muted">
      <Spinner size="lg" label={label} />
      <p>{label}</p>
    </div>
  );
}

export function CardSkeletons({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div
          className="flex animate-pulse flex-col overflow-hidden rounded-[14px] border border-line bg-surface p-2.5"
          key={index}
        >
          <div className="aspect-video w-full rounded-[9px] bg-line" />
          <div className="flex flex-col gap-2.5 px-1 pb-1 pt-3">
            <div className="h-3 w-2/5 rounded-md bg-line" />
            <div className="h-5 w-5/6 rounded-md bg-line" />
            <div className="h-3 w-full rounded-md bg-line" />
            <div className="h-3 w-1/2 rounded-md bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
