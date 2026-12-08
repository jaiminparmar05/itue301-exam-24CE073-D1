import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Package,
  ShieldCheck,
  Clock,
  MapPin,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Truck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { loginUser } from "../services/api";

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registeredMessage = location.state?.registeredMessage || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token) {
    const target = role === "admin" ? "/admin" : role === "agent" ? "/agent" : "/my-parcels";
    return <Navigate to={target} replace />;
  }

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 4) {
      errors.password = "Password must be at least 4 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setForgotNotice(false);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await loginUser(email.trim(), password);
      const authToken = data.token;
      const userObj = data.customer || data.user || { email: email.trim() };
      const userRole = data.role || userObj.role || "customer";

      if (!authToken) {
        setApiError("Invalid response from server. Authentication token missing.");
        return;
      }

      login(userObj, authToken, userRole);
      const target =
        userRole === "admin" ? "/admin" : userRole === "agent" ? "/agent" : "/my-parcels";
      navigate(target, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Invalid email or password. Please check your credentials and try again.";
      setApiError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-brand-panel" aria-label="SwiftParcel Overview">
        <Link to="/" className="auth-logo">
          <div className="auth-logo-icon" aria-hidden="true">
            <Package size={22} />
          </div>
          <span className="auth-logo-text">SwiftParcel</span>
        </Link>

        <div className="auth-hero">
          <div className="auth-illustration-card">
            <div className="auth-illustration-badge" aria-hidden="true">
              <Truck size={28} />
            </div>
            <div className="auth-illustration-meta">
              <h3>Real-Time Hub &amp; Parcel Tracking</h3>
              <p>Instant booking, transparent pricing, and verified hub handoffs.</p>
            </div>
          </div>

          <h1>Delivering Trust, One Parcel at a Time.</h1>
          <p>
            Book regional shipments in seconds, calculate transparent delivery charges
            upfront, and monitor every parcel from hub dispatch to doorstep arrival.
          </p>
        </div>

        <div className="auth-highlights">
          <div className="auth-highlight-item">
            <Clock size={16} />
            <span>Express &amp; Standard</span>
          </div>
          <div className="auth-highlight-item">
            <MapPin size={16} />
            <span>Operational Hubs</span>
          </div>
          <div className="auth-highlight-item">
            <ShieldCheck size={16} />
            <span>Verified Tracking</span>
          </div>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-card-header">
            <h2>Welcome Back</h2>
            <p>Sign in to manage your deliveries.</p>
          </div>

          {registeredMessage && !apiError && (
            <div className="alert alert-success" role="status" style={{ marginBottom: "18px" }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
              <span>{registeredMessage}</span>
            </div>
          )}

          {apiError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: "18px" }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
              <span>{apiError}</span>
            </div>
          )}

          {forgotNotice && (
            <div className="alert alert-info" role="status" style={{ marginBottom: "18px" }}>
              <span>
                Please contact your SwiftParcel administrator to reset your account password.
              </span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                }}
                autoComplete="email"
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="auth-options-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>

              <button
                type="button"
                className="forgot-link"
                onClick={() => setForgotNotice(true)}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={17} className="loading-spinner-icon" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Don&apos;t have an account? <Link to="/signup">Create Account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
