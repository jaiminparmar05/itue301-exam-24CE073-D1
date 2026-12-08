import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ message = "Loading..." }) {
  return (
    <div className="loading-spinner-wrap" role="status" aria-live="polite">
      <Loader2 size={28} className="loading-spinner-icon" />
      <span>{message}</span>
    </div>
  );
}
