import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Package, PlusCircle, Boxes, ShieldCheck, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!token || location.pathname === "/" || location.pathname.startsWith("/admin")) {
    return null;
  }

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login", { replace: true });
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = (
    <div className="navbar-links">
      {role === "customer" && (
        <>
          <Link
            to="/my-parcels"
            className={`nav-link ${isActive("/my-parcels") ? "active" : ""}`}
            onClick={() => setMobileOpen(false)}
          >
            <Boxes size={16} />
            My Parcels
          </Link>
          <Link
            to="/book"
            className={`nav-link ${isActive("/book") ? "active" : ""}`}
            onClick={() => setMobileOpen(false)}
          >
            <PlusCircle size={16} />
            Book Parcel
          </Link>
        </>
      )}
      {role === "agent" && (
        <Link
          to="/agent"
          className={`nav-link ${isActive("/agent") ? "active" : ""}`}
          onClick={() => setMobileOpen(false)}
        >
          <ShieldCheck size={16} />
          Agent Panel
        </Link>
      )}
    </div>
  );

  const userSection = (
    <div className="navbar-user">
      <div className="navbar-user-meta">
        <span className="navbar-user-name">
          {customer?.name || customer?.email || "Account"}
        </span>
        {role && <span className="role-pill">{role}</span>}
      </div>
      <button type="button" className="logout-btn" onClick={handleLogout}>
        <LogOut size={15} />
        Logout
      </button>
    </div>
  );

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={role === "agent" ? "/agent" : "/my-parcels"}
          className="navbar-brand"
          onClick={() => setMobileOpen(false)}
        >
          <span className="navbar-brand-icon" aria-hidden="true">
            <Package size={18} />
          </span>
          <span>SwiftParcel</span>
        </Link>

        {navLinks}
        {userSection}

        <button
          type="button"
          className="navbar-mobile-toggle"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="navbar-mobile-drawer">
          {navLinks}
          {userSection}
        </div>
      )}
    </header>
  );
}
