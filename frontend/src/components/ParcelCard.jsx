import { Package, MapPin, Scale, Truck, IndianRupee, Zap, XCircle } from "lucide-react";
import StatusBadge from "./StatusBadge";

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  originHub,
  isCancelling = false,
  onCancel,
}) {
  const isExpress = serviceType === "express";
  const canCancel = status === "booked";

  return (
    <article className="card parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-id-wrap">
          <div className="parcel-icon-box" aria-hidden="true">
            <Package size={18} />
          </div>
          <div>
            <span className="parcel-tracking-label">Tracking ID</span>
            <span className="parcel-tracking-id">{trackingId}</span>
          </div>
        </div>

        <div className="parcel-badges">
          {isExpress && (
            <span className="express-tag">
              <Zap size={12} />
              EXPRESS
            </span>
          )}
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="parcel-card-body">
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Destination</span>
          <span className="parcel-detail-value">
            <MapPin size={14} color="#64748B" />
            {destinationCity}
          </span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Weight</span>
          <span className="parcel-detail-value">
            <Scale size={14} color="#64748B" />
            {weightKg} kg
          </span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Service Type</span>
          <span className="parcel-detail-value" style={{ textTransform: "capitalize" }}>
            <Truck size={14} color="#64748B" />
            {serviceType}
          </span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Delivery Charge</span>
          <span className="parcel-detail-value">
            <IndianRupee size={14} color="#64748B" />
            ₹{charge}
          </span>
        </div>

        {originHub && (originHub.name || originHub.city) && (
          <div className="parcel-detail-item parcel-origin-row">
            <span className="parcel-detail-label">Origin Hub</span>
            <span className="parcel-detail-value">
              {originHub.name}
              {originHub.city ? `, ${originHub.city}` : ""}
            </span>
          </div>
        )}
      </div>

      {canCancel && (
        <div className="parcel-card-footer">
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={isCancelling}
            onClick={() => onCancel && onCancel(trackingId)}
          >
            <XCircle size={15} />
            {isCancelling ? "Cancelling..." : "Cancel"}
          </button>
        </div>
      )}
    </article>
  );
}
