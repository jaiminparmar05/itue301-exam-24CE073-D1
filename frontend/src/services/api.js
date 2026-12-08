import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
});

function authHeader(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

export async function registerUser(payload) {
  const response = await apiClient.post("/auth/register", payload);
  return response.data;
}

export async function loginUser(email, password) {
  const response = await apiClient.post("/auth/login", { email, password });
  return response.data;
}

export async function fetchHubs() {
  const response = await apiClient.get("/hubs");
  return response.data;
}

export async function bookParcel(payload, token) {
  const response = await apiClient.post("/parcels", payload, authHeader(token));
  return response.data;
}

export async function fetchMyParcels(token) {
  const response = await apiClient.get("/parcels/my", authHeader(token));
  return response.data;
}

export async function cancelParcel(parcelId, token) {
  const response = await apiClient.patch(
    `/parcels/${parcelId}/cancel`,
    {},
    authHeader(token)
  );
  return response.data;
}

// Agent APIs
export async function fetchAgentParcels(token) {
  const response = await apiClient.get("/parcels", authHeader(token));
  return response.data;
}

export async function updateAgentParcelStatus(parcelId, status, token) {
  const response = await apiClient.patch(
    `/parcels/${parcelId}/status`,
    { status },
    authHeader(token)
  );
  return response.data;
}

export async function toggleAgentHubStatus(hubId, token) {
  const response = await apiClient.patch(`/hubs/${hubId}`, {}, authHeader(token));
  return response.data;
}

// Admin APIs
export async function fetchAdminDashboard(token) {
  const response = await apiClient.get("/admin/dashboard", authHeader(token));
  return response.data;
}

export async function fetchAdminCustomers(params, token) {
  const response = await apiClient.get("/admin/customers", {
    ...authHeader(token),
    params,
  });
  return response.data;
}

export async function fetchAdminCustomerById(id, token) {
  const response = await apiClient.get(`/admin/customers/${id}`, authHeader(token));
  return response.data;
}

export async function updateAdminCustomerStatus(id, isActive, token) {
  const response = await apiClient.patch(
    `/admin/customers/${id}/status`,
    { isActive },
    authHeader(token)
  );
  return response.data;
}

export async function fetchAdminAgents(params, token) {
  const response = await apiClient.get("/admin/agents", {
    ...authHeader(token),
    params,
  });
  return response.data;
}

export async function createAdminAgent(payload, token) {
  const response = await apiClient.post("/admin/agents", payload, authHeader(token));
  return response.data;
}

export async function fetchAdminAgentById(id, token) {
  const response = await apiClient.get(`/admin/agents/${id}`, authHeader(token));
  return response.data;
}

export async function updateAdminAgentStatus(id, isActive, token) {
  const response = await apiClient.patch(
    `/admin/agents/${id}/status`,
    { isActive },
    authHeader(token)
  );
  return response.data;
}

export async function fetchAdminParcels(params, token) {
  const response = await apiClient.get("/admin/parcels", {
    ...authHeader(token),
    params,
  });
  return response.data;
}

export async function fetchAdminParcelById(id, token) {
  const response = await apiClient.get(`/admin/parcels/${id}`, authHeader(token));
  return response.data;
}

export async function fetchAdminHubs(params, token) {
  const response = await apiClient.get("/admin/hubs", {
    ...authHeader(token),
    params,
  });
  return response.data;
}

export async function createAdminHub(payload, token) {
  const response = await apiClient.post("/admin/hubs", payload, authHeader(token));
  return response.data;
}

export async function updateAdminHub(id, payload, token) {
  const response = await apiClient.patch(`/admin/hubs/${id}`, payload, authHeader(token));
  return response.data;
}

export async function deleteAdminHub(id, token) {
  const response = await apiClient.delete(`/admin/hubs/${id}`, authHeader(token));
  return response.data;
}

export async function fetchAdminActivity(params, token) {
  const response = await apiClient.get("/admin/activity", {
    ...authHeader(token),
    params,
  });
  return response.data;
}

export default apiClient;
