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
    <div className="mx-auto mb-2.5 mt-4 grid w-[calc(100%-24px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-md)] min-[961px]:mt-9 min-[961px]:min-h-[620px] min-[961px]:w-[min(1100px,calc(100%-40px))] min-[961px]:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] min-[961px]:rounded-[20px]">
      <aside className="relative flex flex-col overflow-hidden bg-[linear-gradient(150deg,#0f172a_0%,#172a55_55%,#1f418f_100%)] px-[22px] py-6 text-white/[0.72] min-[961px]:px-[42px] min-[961px]:py-[38px]">
        <div className="relative z-10">
          <Logo light />
        </div>
        <div className="relative z-10 mt-[18px] max-w-[420px] min-[961px]:mb-6 min-[961px]:mt-12">
          <span className="mb-2.5 inline-flex items-center gap-[7px] text-[0.7rem] font-bold uppercase leading-[1.4] tracking-[0.09em] text-lime before:h-0.5 before:w-[18px] before:rounded-sm before:bg-current before:content-['']">
            {eyebrow}
          </span>
          <h1 className="mb-2.5 text-[clamp(1.85rem,5vw,2.5rem)] font-extrabold leading-[1.1] tracking-[-0.04em] text-white min-[961px]:mb-3.5 min-[961px]:text-[clamp(1.9rem,2.8vw,2.5rem)] [&_em]:font-extrabold [&_em]:not-italic [&_em]:text-lime">
            {title}
          </h1>
          <p className="m-0 text-[0.9rem] leading-[1.7]">{lead}</p>
        </div>
        <ul className="relative z-10 m-0 mb-[18px] hidden max-w-[82%] list-none flex-col gap-2.5 p-0 text-[0.82rem] min-[961px]:flex">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-2.5 leading-[1.45]">
              <span className="grid h-[23px] w-[23px] flex-none place-items-center rounded-full bg-[rgba(183,226,75,0.16)] text-lime">
                <Check size={14} aria-hidden="true" />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </aside>
      <div className="flex items-center justify-center bg-surface px-5 py-6 min-[961px]:px-[clamp(24px,5vw,60px)] min-[961px]:py-[42px]">
        <div className="w-full max-w-[440px]">{children}</div>
      </div>
    </div>
  );
}
