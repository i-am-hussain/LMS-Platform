import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { GraduationCap, Presentation } from "lucide-react";
import { SignUp } from "@clerk/react";
import AuthShell from "../components/AuthShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { firstName } from "../utils/format.js";

const PENDING_ROLE_KEY = "forma_pending_role";

function rememberRole(role) {
  try {
    sessionStorage.setItem(PENDING_ROLE_KEY, role);
  } catch {
    // Storage can be blocked in private browsers.
  }
}

export default function Register() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const from = location.state?.from;

  const [role, setRole] = useState(
    searchParams.get("role") === "educator" ? "educator" : "student",
  );

  useEffect(() => {
    rememberRole(role);
  }, [role]);

  useEffect(() => {
    if (!user) return;
    const target =
      from && from !== "/login" && from !== "/register"
        ? from
        : user.role === "educator"
          ? "/educator"
          : "/dashboard";
    toast.success(
      user.role === "educator"
        ? `Welcome, ${firstName(user.name)}! Your educator studio is ready.`
        : `Welcome to Forma, ${firstName(user.name)}!`,
    );
    navigate(target, { replace: true });
    // The toast should show once when the user becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, from, navigate]);

  return (
    <AuthShell
      eyebrow="Join Forma"
      title={
        <>
          Learn something.
          <br />
          <em>Or teach it.</em>
        </>
      }
      lead="One account gives you a place to learn new skills or share the ones you already have."
      points={[
        "Student accounts can enroll in any course",
        "Educator accounts can upload, publish and earn",
        "Progress and analytics stay in one place",
      ]}
    >
      <div className="mb-[22px]">
        <span className="mb-2.5 inline-flex items-center gap-[7px] text-[0.7rem] font-bold uppercase leading-[1.4] tracking-[0.09em] text-primary-dark before:h-0.5 before:w-[18px] before:rounded-sm before:bg-current before:content-['']">
          Create account
        </span>
        <h2 className="mb-[7px] text-[clamp(1.6rem,2.4vw,1.95rem)] font-extrabold leading-[1.15] tracking-[-0.035em] text-ink">
          Let’s get you started.
        </h2>
        <p className="m-0 text-[0.86rem] text-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-primary-dark underline decoration-[#7f9cf5] underline-offset-[3px] transition-colors hover:decoration-primary"
          >
            Log in
          </Link>
        </p>
      </div>

      <div
        className="mb-4 grid grid-cols-1 gap-3 min-[641px]:grid-cols-2"
        role="group"
        aria-label="Choose account type"
      >
        <button
          type="button"
          className={`flex items-start gap-2.5 rounded-[11px] border-[1.5px] p-3 text-left font-sans text-ink transition-colors ${
            role === "student"
              ? "border-primary bg-primary-soft shadow-[inset_0_0_0_1px_var(--primary)]"
              : "border-line bg-surface hover:border-line-strong"
          }`}
          onClick={() => setRole("student")}
          aria-pressed={role === "student"}
        >
          <span className="grid h-[34px] w-[34px] flex-none place-items-center rounded-[9px] border border-line bg-surface text-primary-dark">
            <GraduationCap size={21} aria-hidden="true" />
          </span>
          <span>
            <strong className="mb-0.5 block text-[0.82rem] leading-[1.3]">I want to learn</strong>
            <small className="block text-[0.7rem] leading-[1.4] text-muted">Enroll in courses and track progress.</small>
          </span>
        </button>
        <button
          type="button"
          className={`flex items-start gap-2.5 rounded-[11px] border-[1.5px] p-3 text-left font-sans text-ink transition-colors ${
            role === "educator"
              ? "border-primary bg-primary-soft shadow-[inset_0_0_0_1px_var(--primary)]"
              : "border-line bg-surface hover:border-line-strong"
          }`}
          onClick={() => setRole("educator")}
          aria-pressed={role === "educator"}
        >
          <span className="grid h-[34px] w-[34px] flex-none place-items-center rounded-[9px] border border-line bg-surface text-primary-dark">
            <Presentation size={21} aria-hidden="true" />
          </span>
          <span>
            <strong className="mb-0.5 block text-[0.82rem] leading-[1.3]">I want to teach</strong>
            <small className="block text-[0.7rem] leading-[1.4] text-muted">Create courses, see analytics and earn.</small>
          </span>
        </button>
      </div>

      <SignUp routing="hash" signInUrl="/login" />
    </AuthShell>
  );
}
