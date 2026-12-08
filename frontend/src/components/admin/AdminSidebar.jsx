import { NavLink } from "react-router-dom";
import {
  Package,
  LayoutDashboard,
  Users,
  Truck,
  Boxes,
  MapPin,
  History,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/agents", label: "Delivery Agents", icon: Truck },
  { to: "/admin/parcels", label: "Parcels", icon: Boxes },
  { to: "/admin/hubs", label: "Hubs", icon: MapPin },
  { to: "/admin/activity", label: "Activity Log", icon: History },
];

export default function AdminSidebar({ isOpen, onClose }) {
  return (
    <>
      <div
        className={`admin-sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`admin-sidebar ${isOpen ? "open" : ""}`} aria-label="Admin navigation">
        <div className="admin-sidebar-brand">
          <span className="admin-sidebar-brand-icon" aria-hidden="true">
            <Package size={18} />
          </span>
          <span>SwiftParcel</span>
          <span className="admin-sidebar-badge">Admin</span>
        </div>

        <nav className="admin-sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
              onClick={onClose}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">SwiftParcel Operations Console</div>
      </aside>
    </>
  );
}
