import { Link } from 'react-router-dom';

export function LogoMark({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Forma"
      className="logo-mark"
    >
      <rect width="64" height="64" rx="17" fill="currentColor" />
      <path className="logo-mark__f" d="M19 18h28v9H30v7h14v9H30v11H19V18z" fill="#d8f36b" />
      <circle cx="47" cy="47" r="6" fill="#ff6b3d" />
    </svg>
  );
}

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link to={to} className={`logo ${light ? 'logo--light' : ''}`} aria-label="Forma home">
      <LogoMark size={34} />
      <span className="logo__word">
        forma<span className="logo__dot">.</span>
      </span>
    </Link>
  );
}
