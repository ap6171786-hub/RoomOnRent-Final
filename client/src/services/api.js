import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

let refreshing;
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const path = request?.url || "";
    if (error.response?.status !== 401 || !request || request._retry ||
      /\/auth\/(login|signup|refresh|phone|password|email)/.test(path)) {
      return Promise.reject(error);
    }
    request._retry = true;
    try {
      refreshing ||= api.post("/auth/refresh").finally(() => { refreshing = null; });
      await refreshing;
      return api(request);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export const getErrorMessage = (error) =>
  error.response?.data?.error || error.response?.data?.message || error.message || "Something went wrong. Please try again.";

export default api;
