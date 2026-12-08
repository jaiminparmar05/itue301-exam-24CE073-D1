import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Eye, X, AlertCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { fetchAdminParcels, fetchAdminParcelById } from "../../services/api";
import StatusBadge from "../../components/StatusBadge";

export default function AdminParcels() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailParcel, setDetailParcel] = useState(null);

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminParcels(
        {
          page,
          limit: 10,
          search: search.trim(),
          status: statusFilter,
          serviceType: serviceFilter,
        },
        token
      );
      setParcels(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.response?.data?.message || "Failed to load parcels.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, serviceFilter, token, logout, navigate]);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  const handleViewParcel = async (id) => {
    try {
      const res = await fetchAdminParcelById(id, token);
      setDetailParcel(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load parcel details.");
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1>Parcel Management</h1>
          <p>Inspect all shipments across customers and hubs (read-only status view).</p>
        </div>
      </div>

      <div className="card admin-toolbar">
        <div className="admin-search-box">
          <Search size={16} className="admin-search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search by Tracking ID…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="admin-filters">
          <select
            className="form-control"
            style={{ width: "auto" }}
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In Transit</option>
            <option value="out-for-delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            className="form-control"
            style={{ width: "auto" }}
            aria-label="Filter by service type"
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Services</option>
            <option value="standard">Standard</option>
            <option value="express">Express</option>
          </select>
        </div>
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
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Destination</th>
                  <th>Weight</th>
                  <th>Service</th>
                  <th>Charge</th>
                  <th>Status</th>
                  <th>Booked On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3].map((n) => (
                    <tr key={n}>
                      <td colSpan={9}>
                        <div className="admin-skeleton" />
                      </td>
                    </tr>
                  ))
                ) : parcels.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "28px" }}>
                      No parcels match your filters.
                    </td>
                  </tr>
                ) : (
                  parcels.map((p) => (
                    <tr key={p._id}>
                      <td style={{ fontWeight: 600 }}>{p.trackingId}</td>
                      <td>{p.customerId?.name || p.customerId?.email || "—"}</td>
                      <td>{p.destinationCity}</td>
                      <td>{p.weightKg} kg</td>
                      <td style={{ textTransform: "capitalize" }}>{p.serviceType}</td>
                      <td>₹{p.charge}</td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleViewParcel(p._id)}
                        >
                          <Eye size={14} /> Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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

      {detailParcel && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Parcel details">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Parcel Details</h2>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close"
                onClick={() => setDetailParcel(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="admin-detail-grid">
              <div className="admin-detail-item">
                <span className="admin-detail-label">Tracking ID</span>
                <span className="admin-detail-value">{detailParcel.trackingId}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Status</span>
                <span className="admin-detail-value">
                  <StatusBadge status={detailParcel.status} />
                </span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Customer</span>
                <span className="admin-detail-value">
                  {detailParcel.customerId?.name} ({detailParcel.customerId?.email})
                </span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Origin Hub</span>
                <span className="admin-detail-value">
                  {detailParcel.originHubId
                    ? `${detailParcel.originHubId.name} (${detailParcel.originHubId.city})`
                    : "—"}
                </span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Destination</span>
                <span className="admin-detail-value">{detailParcel.destinationCity}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Weight &amp; Service</span>
                <span className="admin-detail-value" style={{ textTransform: "capitalize" }}>
                  {detailParcel.weightKg} kg • {detailParcel.serviceType}
                </span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Charge</span>
                <span className="admin-detail-value">₹{detailParcel.charge}</span>
              </div>
              <div className="admin-detail-item">
                <span className="admin-detail-label">Booked At</span>
                <span className="admin-detail-value">
                  {new Date(detailParcel.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
