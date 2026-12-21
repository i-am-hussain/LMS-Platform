export function Spinner({ size = 'md', label = 'Loading' }) {
  return (
    <span className={`spinner spinner--${size}`} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size="lg" label={label} />
      <p>{label}</p>
    </div>
  );
}

export function CardSkeletons({ count = 6 }) {
  return (
    <div className="course-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div className="course-card course-card--skeleton" key={index}>
          <div className="skeleton skeleton--thumb" />
          <div className="course-card__body">
            <div className="skeleton skeleton--line skeleton--short" />
            <div className="skeleton skeleton--line skeleton--title" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--short" />
          </div>
        </div>
      ))}
    </div>
  );
}
