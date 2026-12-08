import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  PlusCircle,
  Filter,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchMyParcels, cancelParcel } from "../services/api";
import ParcelCard from "../components/ParcelCard";
import LoadingSpinner from "../components/LoadingSpinner";

const FILTER_OPTIONS = [
  "All",
  "booked",
  "in-transit",
  "out-for-delivery",
  "delivered",
  "cancelled",
];

export default function MyParcelsPage() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");
  const [cancellingTrackingId, setCancellingTrackingId] = useState(null);
  const [actionMessage, setActionMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    let isMounted = true;

    async function loadParcels() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchMyParcels(token);
        const list = Array.isArray(data) ? data : data.parcels || data.data || [];
        if (isMounted) {
          setParcels(list);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }
        if (isMounted) {
          setError("Unable to load your parcels. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadParcels();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleCancelParcel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel parcel ${trackingId}?`
    );
    if (!confirmed) {
      return;
    }

    const parcelId = target._id || target.id;
    setActionMessage({ type: "", text: "" });
    setCancellingTrackingId(trackingId);

    try {
      const response = await cancelParcel(parcelId, token);
      const updated = response.parcel || response.data || response;

      setParcels((prev) =>
        prev.map((item) =>
          item.trackingId === trackingId
            ? { ...item, ...updated, status: updated.status || "cancelled" }
            : item
        )
      );
      setActionMessage({
        type: "success",
        text: `Parcel ${trackingId} has been cancelled.`,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }
      const message =
        err.response?.data?.message || "Failed to cancel parcel. Please try again.";
      setActionMessage({ type: "error", text: message });
    } finally {
      setCancellingTrackingId(null);
    }
  };

  // Derive filtered list and summary counts directly during render
  const filteredParcels =
    statusFilter === "All"
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const totalCount = parcels.length;
  const bookedCount = parcels.filter((p) => p.status === "booked").length;
  const inTransitCount = parcels.filter(
    (p) => p.status === "in-transit" || p.status === "out-for-delivery"
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === "delivered").length;

  return (
    <main className="page-container">
      <div className="dashboard-header">
        <div className="dashboard-title-group">
          <h1>My Parcels</h1>
          <p>Track and manage all your shipments.</p>
          <span className="user-greeting">
            Welcome back, {customer?.name || customer?.email || "Customer"}
          </span>
        </div>

        <Link to="/book" className="btn btn-primary">
          <PlusCircle size={17} />
          Book New Parcel
        </Link>
      </div>

      <section className="stats-grid" aria-label="Shipment summary">
        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Total Parcels</span>
            <span className="stat-value">{totalCount}</span>
          </div>
          <div className="stat-icon navy" aria-hidden="true">
            <Package size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Booked</span>
            <span className="stat-value">{bookedCount}</span>
          </div>
          <div className="stat-icon blue" aria-hidden="true">
            <Clock size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">In Transit</span>
            <span className="stat-value">{inTransitCount}</span>
          </div>
          <div className="stat-icon orange" aria-hidden="true">
            <Truck size={20} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-meta">
            <span className="stat-label">Delivered</span>
            <span className="stat-value">{deliveredCount}</span>
          </div>
          <div className="stat-icon green" aria-hidden="true">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </section>

      <div className="card parcels-toolbar">
        <div className="toolbar-left">
          <Filter size={16} color="#64748B" />
          <span>
            Showing {filteredParcels.length} of {parcels.length} parcels
          </span>
        </div>

        <div className="toolbar-filter">
          <label htmlFor="status-filter">Filter by status:</label>
          <select
            id="status-filter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionMessage.text && (
        <div
          className={`alert ${
            actionMessage.type === "success" ? "alert-success" : "alert-error"
          }`}
          role="status"
          style={{ marginBottom: "20px" }}
        >
          <span>{actionMessage.text}</span>
        </div>
      )}

      {loading ? (
        <div className="card">
          <LoadingSpinner message="Loading your parcels..." />
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            <Inbox size={26} />
          </div>
          <h3>
            {parcels.length === 0
              ? "No parcels booked yet"
              : `No parcels with status "${statusFilter}"`}
          </h3>
          <p>
            {parcels.length === 0
              ? "Schedule your first delivery with SwiftParcel to track it here."
              : "Try selecting a different status filter to view your other shipments."}
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary" style={{ marginTop: "6px" }}>
              <PlusCircle size={16} />
              Book New Parcel
            </Link>
          )}
        </div>
      ) : (
        <section className="parcels-grid" aria-label="Your parcels">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHub={parcel.originHubId}
              isCancelling={cancellingTrackingId === parcel.trackingId}
              onCancel={handleCancelParcel}
            />
          ))}
        </section>
      )}
    </main>
  );
}
