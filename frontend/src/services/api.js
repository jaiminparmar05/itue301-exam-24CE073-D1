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

export default apiClient;
