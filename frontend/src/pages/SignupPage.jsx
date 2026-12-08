import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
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
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { registerUser } from "../services/api";

function getPasswordStrength(pwd) {
  if (!pwd) {
    return { level: 0, label: "" };
  }
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (/[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score += 1;
  if (pwd.length >= 8 && /[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { level: 1, label: "Weak — use 6+ chars with letters and numbers" };
  if (score === 2) return { level: 2, label: "Medium — add symbols or 8+ chars for stronger security" };
  return { level: 3, label: "Strong password" };
}

export default function SignupPage() {
  const { token, role } = useAuth();
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  if (token) {
    const target = role === "admin" ? "/admin" : role === "agent" ? "/agent" : "/my-parcels";
    return <Navigate to={target} replace />;
  }

  const strength = getPasswordStrength(password);

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = "Full name is required.";
    }

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = "Password must include at least one letter and one number.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setSuccessMessage("");

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
      });

      setSuccessMessage("Registration successful! Redirecting to login...");
      redirectTimerRef.current = setTimeout(() => {
        navigate("/login", {
          replace: true,
          state: {
            registeredMessage: "Account created successfully! Please sign in with your credentials.",
          },
        });
      }, 1000);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Unable to create your account. Please check your details and try again.";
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
              <UserPlus size={26} />
            </div>
            <div className="auth-illustration-meta">
              <h3>Start Shipping in Minutes</h3>
              <p>Create your customer account to book parcels and track every delivery.</p>
            </div>
          </div>

          <h1>Delivering Trust, One Parcel at a Time.</h1>
          <p>
            Register for a free SwiftParcel customer account to calculate shipping estimates,
            schedule hub pickups, and monitor delivery status in real time.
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
            <h2>Create Account</h2>
            <p>Sign up to book and track your parcels.</p>
          </div>

          {apiError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: "18px" }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
              <span>{apiError}</span>
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success" role="status" style={{ marginBottom: "18px" }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
              <span>{successMessage}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="signup-name" className="form-label">
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
                placeholder="Rahul Patel"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: "" }));
                  }
                }}
                autoComplete="name"
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="signup-email" className="form-label">
                Email Address
              </label>
              <input
                id="signup-email"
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
              <label htmlFor="signup-password" className="form-label">
                Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
                  placeholder="Minimum 6 characters (letters + numbers)"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  autoComplete="new-password"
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
              {password && (
                <div className="password-strength" aria-live="polite">
                  <div className="password-strength-bars">
                    <span
                      className={`password-strength-bar ${
                        strength.level >= 1
                          ? strength.level === 1
                            ? "active-weak"
                            : strength.level === 2
                              ? "active-medium"
                              : "active-strong"
                          : ""
                      }`}
                    />
                    <span
                      className={`password-strength-bar ${
                        strength.level >= 2
                          ? strength.level === 2
                            ? "active-medium"
                            : "active-strong"
                          : ""
                      }`}
                    />
                    <span
                      className={`password-strength-bar ${
                        strength.level >= 3 ? "active-strong" : ""
                      }`}
                    />
                  </div>
                  <span className="password-strength-label">{strength.label}</span>
                </div>
              )}
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="signup-confirm-password" className="form-label">
                Confirm Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  className={`form-control ${fieldErrors.confirmPassword ? "is-invalid" : ""}`}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                    }
                  }}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={
                    showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <span className="field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={isSubmitting || Boolean(successMessage)}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={17} className="loading-spinner-icon" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
