import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  CircleAlert,
  GraduationCap,
  Presentation,
} from "lucide-react";
import AuthShell from "../components/AuthShell.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { firstName } from "../utils/format.js";

export default function Register() {
  const { user, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const from = location.state?.from;

  const [role, setRole] = useState(
    searchParams.get("role") === "educator" ? "educator" : "student",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    const target =
      from && from !== "/login" && from !== "/register"
        ? from
        : user.role === "educator"
          ? "/educator"
          : "/dashboard";
    navigate(target, { replace: true });
  }, [user, from, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Tell us your name (at least 2 characters).");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success(
        created.role === "educator"
          ? `Welcome, ${firstName(created.name)}! Your educator studio is ready.`
          : `Welcome to Forma, ${firstName(created.name)}!`,
      );
    } catch (err) {
      setError(err.message || "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  };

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

      {error && (
        <div className="form-alert" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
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

        <div className="field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={
              role === "educator" ? "e.g. Maya Chen" : "e.g. Alex Morgan"
            }
            autoComplete="name"
            maxLength={80}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-row">
          <PasswordField
            id="register-password"
            label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <PasswordField
            id="register-confirm"
            label="Confirm password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repeat your password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn--dark btn--block btn--lg"
          disabled={submitting}
        >
          {submitting
            ? "Creating your account…"
            : role === "educator"
              ? "Create educator account"
              : "Create student account"}
          {!submitting && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </form>

      <p className="auth-fineprint">
        By joining you agree to be a kind, honest member of the Forma learning
        community.
      </p>
    </AuthShell>
  );
}
