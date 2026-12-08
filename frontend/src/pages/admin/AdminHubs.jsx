import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Edit2, Trash2, Power, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminHubs,
  createAdminHub,
  updateAdminHub,
  deleteAdminHub,
} from "../../services/api";

export default function AdminHubs() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [editingHub, setEditingHub] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    city: "",
    pincode: "",
    isOperational: true,
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadHubs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminHubs({ page, limit: 10, search: search.trim() }, token);
      setHubs(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.response?.data?.message || "Failed to load hubs.");
    } finally {
      setLoading(false);
    }
  }, [page, search, token, logout, navigate]);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  const openAddModal = () => {
    setFormError("");
    setEditingHub(null);
    setFormData({ name: "", city: "", pincode: "", isOperational: true });
    setModalMode("add");
  };

  const openEditModal = (hub) => {
    setFormError("");
    setEditingHub(hub);
    setFormData({
      name: hub.name,
      city: hub.city,
      pincode: hub.pincode,
      isOperational: Boolean(hub.isOperational),
    });
    setModalMode("edit");
  };

  const handleSaveHub = async (e) => {
    e.preventDefault();
    setFormError("");
    setFeedback({ type: "", text: "" });
    setSubmitting(true);
    try {
      if (modalMode === "add") {
        const res = await createAdminHub(formData, token);
        setFeedback({ type: "success", text: res.message });
      } else if (modalMode === "edit" && editingHub) {
        const res = await updateAdminHub(editingHub._id, formData, token);
        setFeedback({ type: "success", text: res.message });
      }
      setModalMode(null);
      await loadHubs();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to save hub.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleOperational = async (hub) => {
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateAdminHub(
        hub._id,
        { isOperational: !hub.isOperational },
        token
      );
      setFeedback({ type: "success", text: res.message });
      await loadHubs();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update hub status.",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setFeedback({ type: "", text: "" });
    try {
      const res = await deleteAdminHub(deleteTarget._id, token);
      setFeedback({ type: "success", text: res.message });
      setDeleteTarget(null);
      await loadHubs();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete hub.",
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Hub Management</h1>
          <p>Add, edit, toggle operational status, or remove regional courier hubs.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add Hub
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
            placeholder="Search hubs by name, city, or pincode…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>
          {pagination.total} total hub(s)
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
                  <th>Hub Name</th>
                  <th>City</th>
                  <th>Pincode</th>
                  <th>Operational Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3].map((n) => (
                    <tr key={n}>
                      <td colSpan={5}>
                        <div className="admin-skeleton" />
                      </td>
                    </tr>
                  ))
                ) : hubs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "28px" }}>
                      No hubs found.
                    </td>
                  </tr>
                ) : (
                  hubs.map((hub) => (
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
                        <div className="admin-table-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditModal(hub)}
                          >
                            <Edit2 size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleToggleOperational(hub)}
                          >
                            <Power size={14} />
                            {hub.isOperational ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setDeleteTarget(hub)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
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

      {modalMode && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "add" ? "Add hub" : "Edit hub"}
        >
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>{modalMode === "add" ? "Add New Hub" : "Edit Hub"}</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setModalMode(null)}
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

            <form className="admin-modal-body" onSubmit={handleSaveHub}>
              <div className="form-group">
                <label htmlFor="hub-name" className="form-label">
                  Hub Name
                </label>
                <input
                  id="hub-name"
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="hub-city" className="form-label">
                  City
                </label>
                <input
                  id="hub-city"
                  type="text"
                  className="form-control"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="hub-pincode" className="form-label">
                  Pincode (6 digits)
                </label>
                <input
                  id="hub-pincode"
                  type="text"
                  className="form-control"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  required
                />
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.isOperational}
                  onChange={(e) => setFormData({ ...formData, isOperational: e.target.checked })}
                />
                Operational Hub
              </label>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setModalMode(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? "Saving…" : "Save Hub"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm hub deletion">
          <div className="admin-modal" style={{ maxWidth: "420px" }}>
            <div className="admin-modal-header">
              <h2>Confirm Hub Deletion</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setDeleteTarget(null)}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: "14px" }}>
              Are you sure you want to delete <strong>{deleteTarget.name}</strong> ({deleteTarget.city})?
              Hubs referenced by existing parcels cannot be deleted.
            </p>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={handleConfirmDelete}
              >
                Delete Hub
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
