import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Eye, Power, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminCustomers,
  fetchAdminCustomerById,
  updateAdminCustomerStatus,
} from "../../services/api";
import StatusBadge from "../../components/StatusBadge";

export default function AdminCustomers() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminCustomers({ page, limit: 10, search: search.trim() }, token);
      setCustomers(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.response?.data?.message || "Failed to load customers.");
    } finally {
      setLoading(false);
    }
  }, [page, search, token, logout, navigate]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleViewDetails = async (customerId) => {
    setDetailLoading(true);
    setDetailModal({ customer: null, parcels: [] });
    try {
      const res = await fetchAdminCustomerById(customerId, token);
      setDetailModal(res.data);
    } catch (err) {
      setDetailModal(null);
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load customer details.",
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    const nextActive = confirmTarget.isActive === false;
    setUpdatingId(confirmTarget._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateAdminCustomerStatus(confirmTarget._id, nextActive, token);
      setFeedback({ type: "success", text: res.message });
      setConfirmTarget(null);
      await loadCustomers();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update customer status.",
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
          <h1>Customer Management</h1>
          <p>View registered customers, shipment counts, and manage account status.</p>
        </div>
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
            placeholder="Search by name, email, or phone…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
          {pagination.total} total customer(s)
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
                  <th>Total Parcels</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3].map((n) => (
                    <tr key={n}>
                      <td colSpan={7}>
                        <div className="admin-skeleton" />
                      </td>
                    </tr>
                  ))
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "28px" }}>
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => {
                    const active = c.isActive !== false;
                    return (
                      <tr key={c._id}>
                        <td style={{ fontWeight: 600 }}>{c.name}</td>
                        <td>{c.email}</td>
                        <td>{c.phone || "—"}</td>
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
                        <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                        <td>{c.parcelCount ?? 0}</td>
                        <td>
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleViewDetails(c._id)}
                            >
                              <Eye size={14} /> Details
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                active ? "btn-danger-outline" : "btn-primary"
                              }`}
                              disabled={updatingId === c._id}
                              onClick={() => setConfirmTarget(c)}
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

      {detailModal && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Customer details">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Customer Details</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setDetailModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading || !detailModal.customer ? (
              <div className="admin-skeleton" style={{ height: "120px" }} />
            ) : (
              <div className="admin-modal-body">
                <div className="admin-detail-grid">
                  <div className="admin-detail-item">
                    <span className="admin-detail-label">Name</span>
                    <span className="admin-detail-value">{detailModal.customer.name}</span>
                  </div>
                  <div className="admin-detail-item">
                    <span className="admin-detail-label">Email</span>
                    <span className="admin-detail-value">{detailModal.customer.email}</span>
                  </div>
                  <div className="admin-detail-item">
                    <span className="admin-detail-label">Phone</span>
                    <span className="admin-detail-value">{detailModal.customer.phone || "—"}</span>
                  </div>
                  <div className="admin-detail-item">
                    <span className="admin-detail-label">Status</span>
                    <span className="admin-detail-value">
                      {detailModal.customer.isActive !== false ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <h3 style={{ fontSize: "15px", fontWeight: 700, color: "var(--color-primary)" }}>
                  Parcel History ({detailModal.parcels.length})
                </h3>
                {detailModal.parcels.length === 0 ? (
                  <p style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
                    No parcels booked by this customer.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {detailModal.parcels.map((p) => (
                      <div
                        key={p._id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          border: "1px solid var(--color-border)",
                          borderRadius: "var(--radius-md)",
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "13px" }}>{p.trackingId}</strong>
                          <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                            To {p.destinationCity} • {p.weightKg} kg • ₹{p.charge}
                          </div>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm status change">
          <div className="admin-modal" style={{ maxWidth: "420px" }}>
            <div className="admin-modal-header">
              <h2>Confirm Account Status Change</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setConfirmTarget(null)}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: "14px", color: "var(--color-text)" }}>
              Are you sure you want to{" "}
              <strong>{confirmTarget.isActive !== false ? "deactivate" : "activate"}</strong>{" "}
              customer <strong>{confirmTarget.name}</strong> ({confirmTarget.email})?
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
