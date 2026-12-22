import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api, { clearStoredAuth } from "../../services/api";
import PageTransition from "../../components/common/PageTransition";
import "./LoginPage.css";

const roleRoutes = {
  MANAGER: "/manager",
  HR: "/hr",
  RECRUITER: "/recruiter",
  INTERNAL_EVALUATOR: "/internal-evaluator",
  ASSESSOR: "/external-evaluator",
};

function normalizeRole(rawRole) {
  if (Array.isArray(rawRole)) rawRole = rawRole[0];
  if (rawRole && typeof rawRole === "object") {
    rawRole = rawRole.name || rawRole.value || rawRole.role || rawRole.code;
  }
  return String(rawRole || "")
    .trim()
    .toLowerCase();
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [help, setHelp] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const form = new URLSearchParams();
      form.set("username", email.trim());
      form.set("password", password);

      const response = await api.post("/api/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      const token = response.data?.access_token;
      if (!token) {
        throw new Error("Invalid sign-in response. Please try again.");
      }

      const me = await api.get("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const roles = Array.isArray(me.data?.roles) ? me.data.roles : [];
      const selectedRole = normalizeRole(roles[0]);
      const route = roleRoutes[selectedRole.toUpperCase()];

      if (!route) {
        throw new Error(
          "Your workspace is unavailable. Please contact your administrator.",
        );
      }

      clearStoredAuth();
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("doxa_token", token);
      storage.setItem("doxa_role", selectedRole);

      navigate(route, { replace: true });
    } catch (requestError) {
      clearStoredAuth();
      const status = requestError.response?.status;
      const detail = requestError.response?.data?.detail;
      setError(
        status === 401
          ? "Incorrect email or password."
          : typeof detail === "string"
            ? detail
            : requestError.message ||
              "Unable to sign in. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <PageTransition>
      <main className="auth-page">
        <section className="auth-story" aria-label="About Doxa">
          <div className="auth-story-inner">
            <Link
              to="/login"
              className="brand-lockup"
              aria-label="Doxa, accueil connexion"
            >
              <span className="brand-mark">D</span>
              <span className="brand-name">doxa</span>
            </Link>
            <div className="story-copy">
              <span className="eyebrow">
                <span className="eyebrow-line" /> RECRUITMENT, FINALLY IN SYNC
              </span>
              <h1>
                The right people
                <br />
                move forward <em>together.</em>
              </h1>
              <p>
                A clear, connected workspace for every step of your recruitment
                journey.
              </p>
            </div>
            <div className="story-art" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="art-glow" />
            </div>
            <div className="story-foot">
              <span>BUILT FOR TEAMS THAT HELP PEOPLE GROW</span>
            </div>
          </div>
        </section>

        <section className="auth-form-side">
          <div className="mobile-brand">
            <span className="brand-mark">D</span>
            <span className="brand-name">doxa</span>
          </div>
          <div className="login-panel">
            <div className="welcome-icon">
              <Fingerprint size={23} strokeWidth={1.7} />
            </div>
            <div className="login-heading">
              <span className="login-kicker">WELCOME BACK</span>
              <h2>Sign in</h2>
              <p>Pick up where you left off.</p>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <label className="field-label" htmlFor="email">
                Email address
              </label>
              <div className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="vous@entreprise.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="password-label-row">
                <label className="field-label" htmlFor="password">
                  Password
                </label>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setHelp(true);
                    setError("");
                  }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  className="visibility-button"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <label className="remember-row">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span className="custom-check">
                  <Check size={12} />
                </span>
                <span>Keep me signed in</span>
              </label>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="form-error"
                  role="alert"
                >
                  {error}
                </motion.div>
              )}
              {help && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="form-help"
                  role="status"
                >
                  <Sparkles size={16} />
                  <span>
                    To reset your access, contact your organization
                    administrator. Accounts are created by your HR team.
                  </span>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setHelp(false)}
                  >
                    x
                  </button>
                </motion.div>
              )}
              <button
                className="submit-button"
                type="submit"
                disabled={pending || !email.trim() || !password}
              >
                {pending ? (
                  <>
                    <span className="button-spinner" />
                    Signing in
                  </>
                ) : (
                  <>
                    Sign in <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
            <div className="login-divider">
              <span /> <span>SECURE ACCESS</span> <span />
            </div>
            <div className="security-note">
              <span className="security-icon">
                <LockKeyhole size={14} />
              </span>
              <span>
                Your recruitment data stays protected
                <br />
                and is available according to your role.
              </span>
            </div>
          </div>
          <footer className="auth-footer">
            <span>c 2026 Doxa</span>
            <button
              type="button"
              className="footer-help"
              onClick={() => {
                setHelp(true);
                setError("");
              }}
            >
              Need help?
            </button>
            <span className="footer-status">
              <i /> Secure platform
            </span>
          </footer>
        </section>
      </main>
    </PageTransition>
  );
}

export default LoginPage;
