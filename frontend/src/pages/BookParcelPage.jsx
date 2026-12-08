import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PackagePlus,
  Calculator,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Zap,
  Truck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchHubs, bookParcel } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState("");

  const [originHubId, setOriginHubId] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [serviceType, setServiceType] = useState("standard");

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdParcel, setCreatedParcel] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadHubs() {
      setHubsLoading(true);
      setHubsError("");
      try {
        const data = await fetchHubs();
        const rawList = Array.isArray(data) ? data : data.hubs || data.data || [];
        const operationalHubs = rawList.filter((hub) => hub.isOperational !== false);

        if (isMounted) {
          setHubs(operationalHubs);
          if (operationalHubs.length > 0) {
            setOriginHubId((prev) => prev || operationalHubs[0]._id || operationalHubs[0].id || "");
          }
        }
      } catch {
        if (isMounted) {
          setHubsError("Unable to load operational hubs. Please refresh and try again.");
        }
      } finally {
        if (isMounted) {
          setHubsLoading(false);
        }
      }
    }

    loadHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  // Derive estimated charge directly during render (not stored in useState)
  const parsedWeight = Number(weightKg);
  const hasValidWeight =
    weightKg !== "" && !Number.isNaN(parsedWeight) && parsedWeight >= 0.1 && parsedWeight <= 30;
  const baseCharge = 50 + 20 * (Number.isNaN(parsedWeight) ? 0 : parsedWeight);
  const estimate =
    weightKg !== "" && !Number.isNaN(parsedWeight) && parsedWeight > 0
      ? Math.round(serviceType === "express" ? baseCharge * 1.5 : baseCharge)
      : 0;

  const selectedHub = hubs.find((hub) => (hub._id || hub.id) === originHubId);

  const validate = () => {
    const errors = {};
    if (!originHubId) {
      errors.originHubId = "Please select an operational origin hub.";
    }
    if (!destinationCity.trim()) {
      errors.destinationCity = "Destination city is required.";
    }
    if (weightKg === "" || Number.isNaN(parsedWeight)) {
      errors.weightKg = "Parcel weight is required.";
    } else if (parsedWeight < 0.1 || parsedWeight > 30) {
      errors.weightKg = "Weight must be between 0.1 kg and 30 kg.";
    }
    if (serviceType !== "standard" && serviceType !== "express") {
      errors.serviceType = "Please select a valid service type.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setCreatedParcel(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        originHubId,
        destinationCity: destinationCity.trim(),
        weightKg: Number(weightKg),
        serviceType,
      };
      const response = await bookParcel(payload, token);
      const parcelData = response.parcel || response.data || response;
      setCreatedParcel(parcelData);
      setDestinationCity("");
      setWeightKg("");
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      const message =
        err.response?.data?.message ||
        "Failed to book parcel. Please verify your details and try again.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="page-container">
      <div className="dashboard-header">
        <div className="dashboard-title-group">
          <h1>Book a New Parcel</h1>
          <p>Schedule your next delivery with SwiftParcel.</p>
        </div>
      </div>

      <div className="booking-layout">
        <section className="card booking-form-card" aria-label="Parcel booking form">
          {hubsLoading ? (
            <LoadingSpinner message="Loading operational hubs..." />
          ) : (
            <form className="booking-form" onSubmit={handleSubmit} noValidate>
              {hubsError && (
                <div className="alert alert-error" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{hubsError}</span>
                </div>
              )}

              {submitError && (
                <div className="alert alert-error" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="origin-hub" className="form-label">
                  Origin Hub
                </label>
                <select
                  id="origin-hub"
                  className={`form-control ${fieldErrors.originHubId ? "is-invalid" : ""}`}
                  value={originHubId}
                  onChange={(e) => {
                    setOriginHubId(e.target.value);
                    if (fieldErrors.originHubId) {
                      setFieldErrors((prev) => ({ ...prev, originHubId: "" }));
                    }
                  }}
                  disabled={hubs.length === 0}
                >
                  {hubs.length === 0 ? (
                    <option value="">No operational hubs available</option>
                  ) : (
                    hubs.map((hub) => {
                      const id = hub._id || hub.id;
                      return (
                        <option key={id} value={id}>
                          {hub.name} — {hub.city}
                        </option>
                      );
                    })
                  )}
                </select>
                {fieldErrors.originHubId && (
                  <span className="field-error">{fieldErrors.originHubId}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="destination-city" className="form-label">
                  Destination City
                </label>
                <input
                  id="destination-city"
                  type="text"
                  className={`form-control ${fieldErrors.destinationCity ? "is-invalid" : ""}`}
                  placeholder="e.g. Ahmedabad"
                  value={destinationCity}
                  onChange={(e) => {
                    setDestinationCity(e.target.value);
                    if (fieldErrors.destinationCity) {
                      setFieldErrors((prev) => ({ ...prev, destinationCity: "" }));
                    }
                  }}
                />
                {fieldErrors.destinationCity && (
                  <span className="field-error">{fieldErrors.destinationCity}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="weight-kg" className="form-label">
                  Weight (kg)
                </label>
                <input
                  id="weight-kg"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  className={`form-control ${fieldErrors.weightKg ? "is-invalid" : ""}`}
                  placeholder="0.1 to 30 kg"
                  value={weightKg}
                  onChange={(e) => {
                    setWeightKg(e.target.value);
                    if (fieldErrors.weightKg) {
                      setFieldErrors((prev) => ({ ...prev, weightKg: "" }));
                    }
                  }}
                />
                {fieldErrors.weightKg && (
                  <span className="field-error">{fieldErrors.weightKg}</span>
                )}
              </div>

              <div className="form-group">
                <span className="form-label">Service Type</span>
                <div className="service-options">
                  <label
                    className={`service-option-card ${
                      serviceType === "standard" ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="serviceType"
                      value="standard"
                      checked={serviceType === "standard"}
                      onChange={(e) => setServiceType(e.target.value)}
                    />
                    <div className="service-option-top">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Truck size={15} />
                        Standard
                      </span>
                      <span className="service-rate-pill">1x Rate</span>
                    </div>
                    <span className="service-option-desc">
                      Reliable regional delivery at standard pricing.
                    </span>
                  </label>

                  <label
                    className={`service-option-card ${
                      serviceType === "express" ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="serviceType"
                      value="express"
                      checked={serviceType === "express"}
                      onChange={(e) => setServiceType(e.target.value)}
                    />
                    <div className="service-option-top">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Zap size={15} />
                        Express
                      </span>
                      <span className="service-rate-pill">1.5x Rate</span>
                    </div>
                    <span className="service-option-desc">
                      Priority dispatch and accelerated transit.
                    </span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || hubs.length === 0}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={17} className="loading-spinner-icon" />
                    Confirming Booking...
                  </>
                ) : (
                  <>
                    <PackagePlus size={17} />
                    Confirm Booking
                  </>
                )}
              </button>
            </form>
          )}

          {createdParcel && (
            <div className="booking-success-card" role="status">
              <div className="booking-success-title">
                <CheckCircle2 size={20} />
                <span>Parcel Booked Successfully</span>
              </div>
              <p style={{ fontSize: "14px", color: "#166534" }}>
                Your shipment has been registered. Keep your tracking ID for reference:
              </p>
              <div className="tracking-highlight">
                {createdParcel.trackingId}
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-navy"
                  onClick={() => navigate("/my-parcels")}
                >
                  Go to My Parcels
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </section>

        <aside className="card summary-card" aria-label="Estimated charge summary">
          <div className="summary-card-header">
            <Calculator size={20} color="#2563EB" />
            <h2>Booking Summary</h2>
          </div>

          <div className="summary-rows">
            <div className="summary-row">
              <span className="summary-row-label">Origin Hub</span>
              <span className="summary-row-value">
                {selectedHub ? `${selectedHub.name} (${selectedHub.city})` : "—"}
              </span>
            </div>

            <div className="summary-row">
              <span className="summary-row-label">Destination City</span>
              <span className="summary-row-value">{destinationCity.trim() || "—"}</span>
            </div>

            <div className="summary-row">
              <span className="summary-row-label">Parcel Weight</span>
              <span className="summary-row-value">
                {hasValidWeight ? `${parsedWeight} kg` : "—"}
              </span>
            </div>

            <div className="summary-row">
              <span className="summary-row-label">Service Type</span>
              <span className="summary-row-value" style={{ textTransform: "capitalize" }}>
                {serviceType}
              </span>
            </div>
          </div>

          <div className="summary-total-box">
            <span className="summary-total-label">Estimated charge:</span>
            <span className="summary-total-amount">
              {estimate > 0 ? `₹${estimate}` : "₹0"}
            </span>
          </div>

          <p className="summary-note">
            Formula: ₹50 base + ₹20/kg{serviceType === "express" ? " × 1.5 (Express)" : ""}. Final
            charge is verified and calculated by the server upon booking.
          </p>
        </aside>
      </div>
    </main>
  );
}
