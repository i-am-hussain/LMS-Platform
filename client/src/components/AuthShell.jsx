import { Check } from "lucide-react";
import Logo from "./Logo.jsx";

export default function AuthShell({
  eyebrow,
  title,
  lead,
  points = [],
  children,
}) {
  return (
    <div className="auth-page">
      <div className="auth-aside">
        <div className="auth-aside__glow" aria-hidden="true" />
        <div className="auth-aside__top">
          <Logo light />
        </div>
        <div className="auth-aside__copy">
          <span className="eyebrow eyebrow--lime">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
        <ul className="auth-points">
          {points.map((point) => (
            <li key={point}>
              <span className="auth-points__check">
                <Check size={14} aria-hidden="true" />
              </span>
              {point}
            </li>
          ))}
        </ul>
        <div className="auth-aside__deco" aria-hidden="true">
          <span className="auth-aside__ring" />
          <span className="auth-aside__square" />
        </div>
      </div>
      <div className="auth-main">
        <div className="auth-card">{children}</div>
      </div>
    </div>
  );
}
