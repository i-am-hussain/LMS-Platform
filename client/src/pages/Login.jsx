import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert } from "lucide-react";
import AuthShell from "../components/AuthShell.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { firstName } from "../utils/format.js";

const DEMO_PASSWORD = "Password123!";

export default function Login() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  const fillDemo = (role) => {
    setEmail(role === "educator" ? "maya@forma.demo" : "alex@forma.demo");
    setPassword(DEMO_PASSWORD);
    setError("");
    toast.info("Demo details filled. Press “Log in” to continue.");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      toast.success(`Welcome back, ${firstName(loggedIn.name)}!`);
    } catch (err) {
      setError(err.message || "Could not log you in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title={
        <>
          Pick up where <em>you left off.</em>
        </>
      }
      lead="Log in to open your courses, track your progress and keep learning."
      points={[
        "Your courses and progress are waiting",
        "Preview lessons before you enroll",
        "Educators: check students, earnings and analytics",
      ]}
    >
      <div className="auth-card__head">
        <span className="eyebrow">Log in</span>
        <h2>Good to see you again.</h2>
        <p>
          New to Forma?{" "}
          <Link to="/register" state={location.state}>
            Create an account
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
        <div className="field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <PasswordField
          id="login-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
          required
        />

        <button
          type="submit"
          className="btn btn--dark btn--block btn--lg"
          disabled={submitting}
        >
          {submitting ? "Logging in…" : "Log in"}
          {!submitting && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </form>

      <div className="demo-box">
        <div>
          <strong>Just exploring?</strong>
          <span>
            Demo accounts work after you run <code>npm run seed</code>.
          </span>
        </div>
        <div className="demo-box__buttons">
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={() => fillDemo("student")}
            disabled={submitting}
          >
            Student demo
          </button>
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={() => fillDemo("educator")}
            disabled={submitting}
          >
            Educator demo
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
