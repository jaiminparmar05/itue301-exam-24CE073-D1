import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ClipboardList,
  PackageCheck,
  MapPin,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Power,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  fetchAgentParcels,
  fetchHubs,
  updateAgentParcelStatus,
  toggleAgentHubStatus,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

const NEXT_STATUS = {
  booked: { next: "in-transit", label: "Mark In Transit" },
  "in-transit": { next: "out-for-delivery", label: "Mark Out for Delivery" },
  "out-for-delivery": { next: "delivered", label: "Mark Delivered" },
};

export default function AgentPanel() {
  const { customer, role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    let mounted = true;

    async function loadAgentData() {
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetchAgentParcels(token),
          fetchHubs(),
        ]);
        if (!mounted) return;
        setParcels(parcelsRes.parcels || []);
        setHubs(hubsRes.hubs || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }
        if (mounted) {
          setError(err.response?.data?.message || "Failed to load agent dispatch queue.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      mounted = false;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (parcel) => {
    const transition = NEXT_STATUS[parcel.status];
    if (!transition) return;

    setUpdatingId(parcel._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateAgentParcelStatus(parcel._id, transition.next, token);
      const updated = res.parcel;
      setParcels((prev) =>
        prev.map((p) => (p._id === parcel._id ? { ...p, ...updated } : p))
      );
      setFeedback({
        type: "success",
        text: `Parcel ${parcel.trackingId} updated to ${transition.next}.`,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update parcel status.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleHub = async (hub) => {
    setUpdatingId(hub._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await toggleAgentHubStatus(hub._id, token);
      const updatedHub = res.hub;
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? updatedHub : h)));
      setFeedback({ type: "success", text: res.message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update hub status.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredParcels =
    statusFilter === "All" ? parcels : parcels.filter((p) => p.status === statusFilter);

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

      {feedback.text && (
        <div
          className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
          role="status"
          style={{ marginBottom: "20px" }}
        >
          {feedback.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <section className="card agent-section-card" aria-label="Parcel Status Management" style={{ marginBottom: "24px" }}>
        <div className="agent-section-header" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ClipboardList size={20} color="#2563EB" />
            <h2>Parcel Status Management ({filteredParcels.length})</h2>
          </div>

          <select
            className="form-control"
            style={{ width: "auto" }}
            aria-label="Filter parcels by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In Transit</option>
            <option value="out-for-delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading dispatch queue..." />
        ) : error ? (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        ) : filteredParcels.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon" aria-hidden="true">
              <PackageCheck size={26} />
            </div>
            <h3>No parcels in this view</h3>
            <p>Booked and active shipments will appear here for live status updates.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Origin Hub</th>
                  <th>Destination</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredParcels.map((parcel) => {
                  const transition = NEXT_STATUS[parcel.status];
                  return (
                    <tr key={parcel._id}>
                      <td style={{ fontWeight: 600 }}>{parcel.trackingId}</td>
                      <td>{parcel.customerId?.name || parcel.customerId?.email || "—"}</td>
                      <td>{parcel.originHubId?.name || "—"}</td>
                      <td>{parcel.destinationCity}</td>
                      <td style={{ textTransform: "capitalize" }}>{parcel.serviceType}</td>
                      <td>
                        <StatusBadge status={parcel.status} />
                      </td>
                      <td>
                        {transition ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={updatingId === parcel._id}
                            onClick={() => handleAdvanceStatus(parcel)}
                          >
                            {updatingId === parcel._id ? "Updating..." : transition.label}
                            <ArrowRight size={13} />
                          </button>
                        ) : (
                          <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                            No further transitions
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card agent-section-card" aria-label="Hub Operational Controls">
        <div className="agent-section-header">
          <MapPin size={20} color="#2563EB" />
          <h2>Hub Operational Status</h2>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hub Name</th>
                <th>City</th>
                <th>Pincode</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {hubs.map((hub) => (
                <tr key={hub._id}>
                  <td style={{ fontWeight: 600 }}>{hub.name}</td>
                  <td>{hub.city}</td>
                  <td>{hub.pincode}</td>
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
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={updatingId === hub._id}
                      onClick={() => handleToggleHub(hub)}
                    >
                      <Power size={13} />
                      {hub.isOperational ? "Set Inactive" : "Set Operational"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
