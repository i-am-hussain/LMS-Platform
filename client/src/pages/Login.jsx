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
      <div className="mb-[22px]">
        <span className="mb-2.5 inline-flex items-center gap-[7px] text-[0.7rem] font-bold uppercase leading-[1.4] tracking-[0.09em] text-primary-dark before:h-0.5 before:w-[18px] before:rounded-sm before:bg-current before:content-['']">
          Log in
        </span>
        <h2 className="mb-[7px] text-[clamp(1.6rem,2.4vw,1.95rem)] font-extrabold leading-[1.15] tracking-[-0.035em] text-ink">
          Good to see you again.
        </h2>
        <p className="m-0 text-[0.86rem] text-muted">
          New to Forma?{" "}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-primary-dark underline decoration-[#7f9cf5] underline-offset-[3px] transition-colors hover:decoration-primary"
          >
            Create an account
          </Link>
        </p>
      </div>

      <SignIn routing="hash" signUpUrl="/register" />
    </AuthShell>
  );
}
