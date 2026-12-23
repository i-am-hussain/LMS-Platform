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
      <div className="auth-card__head">
        <span className="eyebrow">Create account</span>
        <h2>Let’s get you started.</h2>
        <p>
          Already have an account?{" "}
          <Link to="/login" state={location.state}>
            Log in
          </Link>
        </p>
      </div>

      <div
        className="role-picker"
        role="group"
        aria-label="Choose account type"
      >
        <button
          type="button"
          className={`role-option ${role === "student" ? "is-active" : ""}`}
          onClick={() => setRole("student")}
          aria-pressed={role === "student"}
        >
          <span className="role-option__icon">
            <GraduationCap size={21} aria-hidden="true" />
          </span>
          <span>
            <strong>I want to learn</strong>
            <small>Enroll in courses and track progress.</small>
          </span>
        </button>
        <button
          type="button"
          className={`role-option ${role === "educator" ? "is-active" : ""}`}
          onClick={() => setRole("educator")}
          aria-pressed={role === "educator"}
        >
          <span className="role-option__icon">
            <Presentation size={21} aria-hidden="true" />
          </span>
          <span>
            <strong>I want to teach</strong>
            <small>Create courses, see analytics and earn.</small>
          </span>
        </button>
      </div>

      <SignUp routing="hash" signInUrl="/login" />
    </AuthShell>
  );
}
