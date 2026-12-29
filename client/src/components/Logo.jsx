import { Link } from 'react-router-dom';

export function LogoMark({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Forma"
      className={`flex-none ${className}`.trim()}
    >
      <rect width="64" height="64" rx="17" fill="#2557e8" />
      <path d="M19 18h28v9H30v7h14v9H30v11H19V18z" fill="#ffffff" />
    </svg>
  );
}

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link
      to={to}
      className="inline-flex flex-none items-center gap-2.5 no-underline"
      aria-label="Forma home"
    >
      <LogoMark size={34} />
      <span
        className={`font-heading text-[21px] font-extrabold leading-none tracking-[-0.035em] max-sm:text-[1.18rem] ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        Forma
      </span>
    </Link>
  );
}
