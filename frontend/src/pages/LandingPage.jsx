import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Truck,
  Zap,
  MapPin,
  ShieldCheck,
  Calculator,
  Clock,
  CheckCircle2,
  ArrowRight,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { token, role } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardPath =
    role === "admin" ? "/admin" : role === "agent" ? "/agent" : "/my-parcels";

  return (
    <div className="landing-page">
      {/* 1. Navigation Bar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-icon" aria-hidden="true">
              <Package size={20} />
            </span>
            <span>SwiftParcel</span>
          </Link>

          <nav className="landing-nav-links" aria-label="Primary navigation">
            <a href="#home">Home</a>
            <a href="#services">Services</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#about">About Us</a>
          </nav>

          <div className="landing-nav-actions">
            {token ? (
              <Link to={dashboardPath} className="btn btn-primary">
                Go to Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline">
                  Login
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="landing-mobile-toggle"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="landing-mobile-drawer">
            <a href="#home" onClick={() => setMobileMenuOpen(false)}>
              Home
            </a>
            <a href="#services" onClick={() => setMobileMenuOpen(false)}>
              Services
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              How It Works
            </a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)}>
              About Us
            </a>

            <div className="landing-mobile-actions">
              {token ? (
                <Link
                  to={dashboardPath}
                  className="btn btn-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn btn-outline"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="btn btn-primary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section id="home" className="landing-hero">
        <div className="landing-hero-inner">
          <div>
            <div className="hero-eyebrow">
              <Zap size={14} />
              <span>Regional Courier Booking &amp; Tracking</span>
            </div>
            <h1>Deliver Smarter. Ship Faster.</h1>
            <p className="landing-hero-sub">
              Your trusted courier partner for fast, secure, and reliable deliveries. Book
              parcels, track shipments, and manage deliveries with ease.
            </p>
            <div className="hero-ctas">
              <Link to={token ? dashboardPath : "/signup"} className="btn btn-primary">
                {token ? "Open Dashboard" : "Get Started"}
                <ArrowRight size={17} />
              </Link>
              {!token && (
                <Link to="/login" className="btn btn-hero-secondary">
                  Login
                </Link>
              )}
            </div>
          </div>

          <div className="hero-visual-card" aria-label="Shipment lifecycle preview">
            <div className="hero-visual-header">
              <div className="hero-visual-title">
                <Package size={18} color="#2563EB" />
                <span>Shipment Tracking Overview</span>
              </div>
              <span className="express-tag">EXPRESS</span>
            </div>

            <div className="hero-timeline">
              <div className="hero-timeline-step">
                <span className="hero-timeline-left">
                  <CheckCircle2 size={16} color="#2563EB" />
                  Parcel Booked at Origin Hub
                </span>
                <span className="status-badge status-badge--blue">Booked</span>
              </div>
              <div className="hero-timeline-step">
                <span className="hero-timeline-left">
                  <Truck size={16} color="#C2410C" />
                  Dispatched Between Hubs
                </span>
                <span className="status-badge status-badge--orange">In Transit</span>
              </div>
              <div className="hero-timeline-step">
                <span className="hero-timeline-left">
                  <MapPin size={16} color="#15803D" />
                  Delivered to Destination City
                </span>
                <span className="status-badge status-badge--green">Delivered</span>
              </div>
            </div>

            <div className="hero-visual-footer">
              <span>Transparent formula: ₹50 + ₹20/kg</span>
              <strong style={{ color: "var(--color-primary)" }}>Instant Tracking ID</strong>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Services Section */}
      <section id="services" className="landing-section landing-section--white">
        <div className="landing-section-inner">
          <div className="section-heading">
            <span className="section-kicker">Our Services</span>
            <h2>Built for Every Delivery Need</h2>
            <p>
              Choose the shipping speed that fits your schedule and monitor every milestone
              from booking to delivery.
            </p>
          </div>

          <div className="services-grid">
            <article className="card service-card">
              <div className="service-icon-box" aria-hidden="true">
                <Truck size={24} />
              </div>
              <h3>Standard Delivery</h3>
              <p>
                Affordable and reliable parcel delivery across operational hubs with clear
                per-kilogram pricing.
              </p>
            </article>

            <article className="card service-card">
              <div className="service-icon-box" aria-hidden="true">
                <Zap size={24} />
              </div>
              <h3>Express Delivery</h3>
              <p>
                Faster delivery for urgent shipments with priority handling and instant
                charge calculation before you confirm.
              </p>
            </article>

            <article className="card service-card">
              <div className="service-icon-box" aria-hidden="true">
                <MapPin size={24} />
              </div>
              <h3>Real-Time Tracking</h3>
              <p>
                Stay informed about your parcel status as it moves from booked to in-transit,
                out-for-delivery, and delivered.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 4. How It Works */}
      <section id="how-it-works" className="landing-section">
        <div className="landing-section-inner">
          <div className="section-heading">
            <span className="section-kicker">How It Works</span>
            <h2>Ship in Three Simple Steps</h2>
            <p>Go from account setup to live shipment tracking in minutes.</p>
          </div>

          <div className="steps-grid">
            <article className="card step-card">
              <div className="step-number">1</div>
              <h3>Create an Account</h3>
              <p>Register on SwiftParcel with your name and email to access your dashboard.</p>
            </article>

            <article className="card step-card">
              <div className="step-number">2</div>
              <h3>Book Your Parcel</h3>
              <p>
                Select an operational origin hub, destination city, parcel weight, and
                standard or express service.
              </p>
            </article>

            <article className="card step-card">
              <div className="step-number">3</div>
              <h3>Track Your Delivery</h3>
              <p>
                Monitor parcel progress through its tracking status and filter shipments in
                My Parcels.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 5. Why Choose SwiftParcel */}
      <section id="about" className="landing-section landing-section--white">
        <div className="landing-section-inner">
          <div className="section-heading">
            <span className="section-kicker">About Us</span>
            <h2>Why Choose SwiftParcel</h2>
            <p>
              Designed for reliability, clear pricing, and role-secured courier operations.
            </p>
          </div>

          <div className="benefits-grid">
            <article className="card benefit-card">
              <div className="benefit-icon" aria-hidden="true">
                <Package size={22} />
              </div>
              <div>
                <h3>Easy Parcel Booking</h3>
                <p>
                  Schedule shipments from operational hubs with immediate tracking ID
                  generation.
                </p>
              </div>
            </article>

            <article className="card benefit-card">
              <div className="benefit-icon" aria-hidden="true">
                <Calculator size={22} />
              </div>
              <div>
                <h3>Transparent Pricing</h3>
                <p>
                  Preview estimated charges live before booking, verified server-side on
                  submission.
                </p>
              </div>
            </article>

            <article className="card benefit-card">
              <div className="benefit-icon" aria-hidden="true">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3>Secure Delivery Management</h3>
                <p>
                  Protected JWT authentication ensures customers only manage their own
                  shipments.
                </p>
              </div>
            </article>

            <article className="card benefit-card">
              <div className="benefit-icon" aria-hidden="true">
                <Clock size={22} />
              </div>
              <div>
                <h3>Real-Time Status Updates</h3>
                <p>
                  Filter shipments by status and cancel eligible booked parcels with one
                  click.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 6. Call-to-Action Section */}
      <section className="cta-section">
        <div className="cta-box">
          <h2>Ready to Send Your First Parcel?</h2>
          <p>Join SwiftParcel and make parcel delivery simple.</p>
          <Link to={token ? dashboardPath : "/signup"} className="btn btn-primary">
            {token ? "Go to My Parcels" : "Create Your Account"}
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* 7. Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div>
            <Link to="/" className="landing-brand" style={{ color: "#FFFFFF" }}>
              <span
                className="landing-brand-icon"
                style={{ backgroundColor: "var(--color-secondary)" }}
                aria-hidden="true"
              >
                <Package size={18} />
              </span>
              <span>SwiftParcel</span>
            </Link>
            <p className="footer-brand-desc">
              Fast, reliable courier booking and parcel tracking across operational regional
              hubs.
            </p>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li>
                <a href="#home">Home</a>
              </li>
              <li>
                <a href="#how-it-works">How It Works</a>
              </li>
              <li>
                <Link to="/login">Login</Link>
              </li>
              <li>
                <Link to="/signup">Create Account</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Services</h4>
            <ul className="footer-links">
              <li>
                <a href="#services">Standard Delivery</a>
              </li>
              <li>
                <a href="#services">Express Delivery</a>
              </li>
              <li>
                <a href="#services">Real-Time Tracking</a>
              </li>
              <li>
                <a href="#about">Why SwiftParcel</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="landing-footer-bottom">
          &copy; 2026 SwiftParcel. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
