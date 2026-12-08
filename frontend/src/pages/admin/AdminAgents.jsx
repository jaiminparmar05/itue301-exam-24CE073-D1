import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Eye, Power, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminAgents,
  createAdminAgent,
  fetchAdminAgentById,
  updateAdminAgentStatus,
} from "../../services/api";

export default function AdminAgents() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [agents, setAgents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", password: "" });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [detailAgent, setDetailAgent] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminAgents({ page, limit: 10, search: search.trim() }, token);
      setAgents(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.response?.data?.message || "Failed to load delivery agents.");
    } finally {
      setLoading(false);
    }
  }, [page, search, token, logout, navigate]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setFormError("");
    setFeedback({ type: "", text: "" });
    setSubmitting(true);
    try {
      const res = await createAdminAgent(formData, token);
      setFeedback({ type: "success", text: res.message || "Delivery agent created." });
      setShowAddModal(false);
      setFormData({ name: "", email: "", phone: "", password: "" });
      await loadAgents();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create delivery agent.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewAgent = async (id) => {
    try {
      const res = await fetchAdminAgentById(id, token);
      setDetailAgent(res.data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load agent details.",
      });
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    const nextActive = confirmTarget.isActive === false;
    setUpdatingId(confirmTarget._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateAdminAgentStatus(confirmTarget._id, nextActive, token);
      setFeedback({ type: "success", text: res.message });
      setConfirmTarget(null);
      await loadAgents();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update agent status.",
      });
      setConfirmTarget(null);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Delivery Agent Management</h1>
          <p>Create, inspect, and activate or deactivate delivery agent accounts.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormError("");
            setShowAddModal(true);
          }}
        >
          <UserPlus size={16} /> Add Delivery Agent
        </button>
      </div>

      {feedback.text && (
        <div
          className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
          role="status"
          style={{ marginBottom: "16px" }}
        >
          {feedback.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="card admin-toolbar">
        <div className="admin-search-box">
          <Search size={16} className="admin-search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search agents by name, email, or phone…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
          {pagination.total} total agent(s)
        </span>
      </div>

      {error ? (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : (
        <div className="card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3].map((n) => (
                    <tr key={n}>
                      <td colSpan={6}>
                        <div className="admin-skeleton" />
                      </td>
                    </tr>
                  ))
                ) : agents.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "28px" }}>
                      No delivery agents found.
                    </td>
                  </tr>
                ) : (
                  agents.map((a) => {
                    const active = a.isActive !== false;
                    return (
                      <tr key={a._id}>
                        <td style={{ fontWeight: 600 }}>{a.name}</td>
                        <td>{a.email}</td>
                        <td>{a.phone || "—"}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              active ? "status-badge--green" : "status-badge--grey"
                            }`}
                          >
                            <span className="status-badge-dot" aria-hidden="true" />
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>{new Date(a.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleViewAgent(a._id)}
                            >
                              <Eye size={14} /> Details
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                active ? "btn-danger-outline" : "btn-primary"
                              }`}
                              disabled={updatingId === a._id}
                              onClick={() => setConfirmTarget(a)}
                            >
                              <Power size={14} />
                              {active ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="admin-pagination-controls">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add delivery agent">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Add Delivery Agent</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setShowAddModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: "14px" }}>
                <AlertCircle size={18} />
                <span>{formError}</span>
              </div>
            )}

            <form className="admin-modal-body" onSubmit={handleCreateAgent}>
              <div className="form-group">
                <label htmlFor="agent-name" className="form-label">
                  Full Name
                </label>
                <input
                  id="agent-name"
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="agent-email" className="form-label">
                  Email Address
                </label>
                <input
                  id="agent-email"
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="agent-phone" className="form-label">
                  Phone Number
                </label>
                <input
                  id="agent-phone"
                  type="text"
                  className="form-control"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="agent-password" className="form-label">
                  Temporary Password
                </label>
                <input
                  id="agent-password"
                  type="password"
                  className="form-control"
                  placeholder="Min 6 chars, letters + numbers"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Agent"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailAgent && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Agent details">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Delivery Agent Details</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setDetailAgent(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="admin-detail-grid">
              <div className="admin-detail-item">
                <span className="admin-detail-label">Name</span>
                <span className="admin-detail-value">{detailAgent.name}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Email</span>
                <span className="admin-detail-value">{detailAgent.email}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Phone</span>
                <span className="admin-detail-value">{detailAgent.phone || "—"}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Status</span>
                <span className="admin-detail-value">
                  {detailAgent.isActive !== false ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Registered</span>
                <span className="admin-detail-value">
                  {new Date(detailAgent.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm agent status">
          <div className="admin-modal" style={{ maxWidth: "420px" }}>
            <div className="admin-modal-header">
              <h2>Confirm Agent Status Change</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setConfirmTarget(null)}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: "14px" }}>
              Are you sure you want to{" "}
              <strong>{confirmTarget.isActive !== false ? "deactivate" : "activate"}</strong>{" "}
              delivery agent <strong>{confirmTarget.name}</strong>?
            </p>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={updatingId === confirmTarget._id}
                onClick={handleConfirmToggle}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
