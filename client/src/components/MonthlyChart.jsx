import { formatPrice } from "../utils/format.js";

/**
 * Small CSS bar chart for the last six months.
 * Each item: { label, revenue, enrollments }.
 */
export default function MonthlyChart({
  data = [],
  valueKey = "revenue",
  formatValue = formatPrice,
  caption = "Last 6 months",
}) {
  const maxValue = Math.max(
    ...data.map((item) => Number(item[valueKey]) || 0),
    0,
  );
  const hasValues = maxValue > 0;

  return (
    <div className="bar-chart">
      <div
        className="bar-chart__plot"
        role="img"
        aria-label={`${caption}: monthly ${valueKey === "revenue" ? "earnings" : valueKey}`}
      >
        {data.map((item) => {
          const value = Number(item[valueKey]) || 0;
          const height = hasValues ? Math.max((value / maxValue) * 100, 3) : 3;
          return (
            <div
              className={`bar-col ${value === 0 ? "is-zero" : ""}`}
              key={item.label}
              title={`${item.label}: ${formatValue(value)} from ${item.enrollments} ${item.enrollments === 1 ? "enrollment" : "enrollments"}`}
            >
              <span className="bar-col__value">
                {value > 0 ? formatValue(value) : ""}
              </span>
              <div className="bar-col__track">
                <div
                  className="bar-col__fill"
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="bar-col__label">{item.label}</span>
            </div>
          );
        })}
      </div>
      {!hasValues && (
        <p className="bar-chart__empty">
          No paid enrollments in this period yet.
        </p>
      )}
    </div>
  );
}
