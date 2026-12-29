import { Star } from 'lucide-react';

/** Shows a 0–5 star rating, or lets the user pick one when onChange is given. */
export default function StarRating({ value = 0, onChange, size = 16, label = '' }) {
  const rounded = Math.round(Number(value) || 0);
  if (typeof onChange !== 'function') {
    return (
      <span
        className="inline-flex items-center gap-0.5 text-star"
        aria-label={label || `Rated ${Number(value) || 0} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            aria-hidden="true"
            fill={star <= rounded ? 'currentColor' : 'none'}
          />
        ))}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-0.5 text-star"
      role="radiogroup"
      aria-label={label || 'Choose a rating'}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={rounded === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110"
          onClick={() => onChange(star)}
        >
          <Star size={size} aria-hidden="true" fill={star <= rounded ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  );
}
