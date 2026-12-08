import { useNavigate } from "react-router-dom";
import { Menu, X, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function AdminNavbar({ sidebarOpen, onToggleSidebar }) {
  const { customer, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          type="button"
          className="admin-mobile-toggle"
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          onClick={onToggleSidebar}
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <span className="admin-topbar-title">Admin Control Center</span>
      </div>

      <div className="admin-topbar-right">
        <div className="admin-profile-meta">
          <span className="admin-profile-name">
            {customer?.name || customer?.email || "Administrator"}
          </span>
          <span className="admin-profile-role">{role || "admin"}</span>
        </div>

        <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </header>
  );
}
