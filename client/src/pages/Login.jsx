import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SignIn } from "@clerk/react";
import AuthShell from "../components/AuthShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { firstName } from "../utils/format.js";

export default function Login() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  useEffect(() => {
    if (!user) return;
    const target =
      from && from !== "/login" && from !== "/register"
        ? from
        : user.role === "educator"
          ? "/educator"
          : "/dashboard";
    if (user) toast.success(`Welcome back, ${firstName(user.name)}!`);
    navigate(target, { replace: true });
    // The toast should show once when the user becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, from, navigate]);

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

      <SignIn routing="hash" signUpUrl="/register" />
    </AuthShell>
  );
}
