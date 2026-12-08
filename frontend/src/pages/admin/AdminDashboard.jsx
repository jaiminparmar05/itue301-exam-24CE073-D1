import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  Truck,
  Boxes,
  IndianRupee,
  MapPin,
  History,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminDashboard,
  fetchAdminParcels,
  fetchAdminActivity,
  fetchAdminHubs,
} from "../../services/api";
import StatusBadge from "../../components/StatusBadge";

const STATUS_DISTRIBUTION_CONFIG = [
  { key: "bookedParcels", label: "Booked", color: "#2563EB" },
  { key: "inTransitParcels", label: "In Transit", color: "#D97706" },
  { key: "outForDeliveryParcels", label: "Out for Delivery", color: "#7C3AED" },
  { key: "deliveredParcels", label: "Delivered", color: "#16A34A" },
  { key: "cancelledParcels", label: "Cancelled", color: "#64748B" },
];

export default function AdminDashboard() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [recentParcels, setRecentParcels] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const [dashRes, parcelsRes, activityRes, hubsRes] = await Promise.all([
          fetchAdminDashboard(token),
          fetchAdminParcels({ page: 1, limit: 5 }, token),
          fetchAdminActivity({ page: 1, limit: 5 }, token),
          fetchAdminHubs({ page: 1, limit: 6 }, token),
        ]);

        if (!mounted) return;
        setStats(dashRes.data);
        setRecentParcels(parcelsRes.data || []);
        setRecentActivities(activityRes.data || []);
        setHubs(hubsRes.data || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }
        if (mounted) {
          setError(err.response?.data?.message || "Failed to load dashboard statistics.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, [token, logout, navigate]);

  if (loading) {
    return (
      <div>
        <div className="admin-page-header">
          <div>
            <h1>Dashboard Overview</h1>
            <p>Loading platform metrics…</p>
          </div>
        </div>
        <div className="admin-stats-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card stat-card">
              <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="admin-skeleton" style={{ width: "55%" }} />
                <div className="admin-skeleton" style={{ width: "35%", height: "26px" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        <AlertCircle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  const totalParcels = stats?.totalParcels || 0;

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Welcome back, {customer?.name || "Admin"}</h1>
          <p>Real-time overview of customers, delivery agents, parcels, hubs, and revenue.</p>
        </div>
      </div>

      <section className="admin-stats-grid" aria-label="Key metrics">
        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Total Customers</span>
            <span className="stat-value">{stats?.totalCustomers ?? 0}</span>
          </div>
          <div className="stat-icon blue" aria-hidden="true">
            <Users size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Delivery Agents</span>
            <span className="stat-value">{stats?.totalAgents ?? 0}</span>
          </div>
          <div className="stat-icon navy" aria-hidden="true">
            <Truck size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Total Parcels</span>
            <span className="stat-value">{totalParcels}</span>
          </div>
          <div className="stat-icon orange" aria-hidden="true">
            <Boxes size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">₹{stats?.totalRevenue ?? 0}</span>
          </div>
          <div className="stat-icon green" aria-hidden="true">
            <IndianRupee size={20} />
          </div>
        </div>
      </section>

      <div className="admin-dashboard-grid">
        <section className="card admin-panel-card" aria-label="Parcel status distribution">
          <div className="admin-panel-card-header">
            <h2>Parcel Status Distribution</h2>
            <Link to="/admin/parcels" className="btn btn-outline btn-sm">
              View All <ArrowRight size={13} />
            </Link>
          </div>

          <div className="admin-dist-list">
            {STATUS_DISTRIBUTION_CONFIG.map(({ key, label, color }) => {
              const count = stats?.[key] ?? 0;
              const pct = totalParcels > 0 ? Math.round((count / totalParcels) * 100) : 0;
              return (
                <div key={key} className="admin-dist-row">
                  <div className="admin-dist-meta">
                    <span>{label}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="admin-dist-bar">
                    <div
                      className="admin-dist-fill"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card admin-panel-card" aria-label="Hub operational overview">
          <div className="admin-panel-card-header">
            <h2>
              <MapPin size={16} style={{ verticalAlign: "text-bottom", marginRight: "6px" }} />
              Hub Overview ({stats?.operationalHubs ?? 0}/{stats?.totalHubs ?? 0} Operational)
            </h2>
            <Link to="/admin/hubs" className="btn btn-outline btn-sm">
              Manage <ArrowRight size={13} />
            </Link>
          </div>

          {hubs.length === 0 ? (
            <p style={{ fontSize: "14px", color: "var(--color-text-secondary)" }}>
              No hubs configured yet.
            </p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>City</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            hub.isOperational ? "status-badge--green" : "status-badge--grey"
                          }`}
                        >
                          <span className="status-badge-dot" aria-hidden="true" />
                          {hub.isOperational ? "Operational" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="admin-dashboard-grid">
        <section className="card admin-panel-card" aria-label="Recent parcels">
          <div className="admin-panel-card-header">
            <h2>Recent Parcels</h2>
            <Link to="/admin/parcels" className="btn btn-outline btn-sm">
              All Parcels <ArrowRight size={13} />
            </Link>
          </div>

          {recentParcels.length === 0 ? (
            <p style={{ fontSize: "14px", color: "var(--color-text-secondary)" }}>
              No parcels booked yet.
            </p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Destination</th>
                    <th>Charge</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentParcels.map((p) => (
                    <tr key={p._id}>
                      <td style={{ fontWeight: 600 }}>{p.trackingId}</td>
                      <td>{p.destinationCity}</td>
                      <td>₹{p.charge}</td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card admin-panel-card" aria-label="Recent admin activities">
          <div className="admin-panel-card-header">
            <h2>
              <History size={16} style={{ verticalAlign: "text-bottom", marginRight: "6px" }} />
              Recent Admin Activity
            </h2>
            <Link to="/admin/activity" className="btn btn-outline btn-sm">
              Full Log <ArrowRight size={13} />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <p style={{ fontSize: "14px", color: "var(--color-text-secondary)" }}>
              No administrative actions recorded yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {recentActivities.map((act) => (
                <div
                  key={act._id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: "#f8fafc",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <strong style={{ fontSize: "13px", color: "var(--color-primary)" }}>
                      {act.action}
                    </strong>
                    <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                      {new Date(act.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginTop: "3px" }}>
                    {act.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
