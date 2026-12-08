import React, { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import BookParcelPage from "./pages/BookParcelPage";
import MyParcelsPage from "./pages/MyParcelsPage";

const AgentPanel = React.lazy(() => import("./pages/AgentPanel"));
const AdminLayout = React.lazy(() => import("./components/admin/AdminLayout"));
const AdminDashboard = React.lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCustomers = React.lazy(() => import("./pages/admin/AdminCustomers"));
const AdminAgents = React.lazy(() => import("./pages/admin/AdminAgents"));
const AdminParcels = React.lazy(() => import("./pages/admin/AdminParcels"));
const AdminHubs = React.lazy(() => import("./pages/admin/AdminHubs"));
const AdminActivity = React.lazy(() => import("./pages/admin/AdminActivity"));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <NavBar />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/book"
              element={
                <ProtectedRoute requiredRole="customer">
                  <BookParcelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-parcels"
              element={
                <ProtectedRoute requiredRole="customer">
                  <MyParcelsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent"
              element={
                <ProtectedRoute requiredRole="agent">
                  <Suspense
                    fallback={
                      <div className="suspense-fallback" role="status">
                        Loading agent tools…
                      </div>
                    }
                  >
                    <AgentPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminProtectedRoute>
                  <Suspense
                    fallback={
                      <div className="suspense-fallback" role="status">
                        Loading admin console…
                      </div>
                    }
                  >
                    <AdminLayout />
                  </Suspense>
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="agents" element={<AdminAgents />} />
              <Route path="parcels" element={<AdminParcels />} />
              <Route path="hubs" element={<AdminHubs />} />
              <Route path="activity" element={<AdminActivity />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
