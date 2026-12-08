import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminProtectedRoute({ children }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (role === "customer") {
    return <Navigate to="/my-parcels" replace />;
  }

  if (role === "agent") {
    return <Navigate to="/agent" replace />;
  }

  if (role !== "admin") {
    return <Navigate to="/login" replace />;
  }

  return children;
}
