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
      <defs>
        <linearGradient id="forma-logo-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f72f7" />
          <stop offset="1" stopColor="#1a3fba" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill="url(#forma-logo-blue)" />
      <path d="M18 13h27v9H28v6.5h13v9H28V47H18V13z" fill="#ffffff" />
      <rect x="18" y="50" width="28" height="5.5" rx="2.75" fill="#b7e24b" />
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
