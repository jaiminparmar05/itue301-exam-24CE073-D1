const statusColors = {
  booked: "blue",
  "in-transit": "orange",
  "out-for-delivery": "purple",
  delivered: "green",
  cancelled: "grey",
};

const statusLabels = {
  booked: "Booked",
  "in-transit": "In Transit",
  "out-for-delivery": "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function StatusBadge({ status }) {
  const color = statusColors[status] || "grey";
  const label = statusLabels[status] || status || "Unknown";

  return (
    <span className={`status-badge status-badge--${color}`}>
      <span className="status-badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
