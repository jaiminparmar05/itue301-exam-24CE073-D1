import { ShieldCheck, ClipboardList, PackageCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AgentPanel() {
  const { customer, role } = useAuth();

  return (
    <main className="page-container">
      <div className="dashboard-header">
        <div className="dashboard-title-group">
          <h1>Delivery Agent Panel</h1>
          <p>Manage parcel operations and delivery updates.</p>
        </div>
      </div>

      <section className="card agent-profile-card" aria-label="Agent profile">
        <div className="agent-profile-info">
          <div className="agent-avatar" aria-hidden="true">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--color-primary)" }}>
              {customer?.name || "Delivery Agent"}
            </h2>
            <p style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
              {customer?.email || "Authenticated Agent Session"}
            </p>
          </div>
        </div>
        <span className="status-badge status-badge--blue">Role: {role}</span>
      </section>

      <section className="card agent-section-card" aria-label="Parcel Status Management">
        <div className="agent-section-header">
          <ClipboardList size={20} color="#2563EB" />
          <h2>Parcel Status Management</h2>
        </div>

        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            <PackageCheck size={26} />
          </div>
          <h3>Status Update Queue</h3>
          <p>
            Assigned shipments and forward-only status controls (Booked → In Transit → Out for
            Delivery → Delivered) will appear here for live agent dispatch updates.
          </p>
        </div>
      </section>
    </main>
  );
}
