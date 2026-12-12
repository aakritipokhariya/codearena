import axios from "axios";

// In development Vite proxies /api to Flask. In production set VITE_API_URL,
// e.g. https://codearena-api.onrender.com/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 90000,
});

export const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

api.interceptors.request.use((config) => {
  const token = storage.get("ca_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errorMessage(err) {
  return err?.response?.data?.error || err?.message || "Something went wrong";
}

export default api;
