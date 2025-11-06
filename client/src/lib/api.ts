import axios from "axios";

// Use VITE_API_URL if available, otherwise derive from current origin
const baseURL = (import.meta.env.VITE_API_URL as string) || window.location.origin;

const api = axios.create({
  baseURL,
  withCredentials: true, // send cookies with requests
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    if (status === 401) {
      try {
        if (!window.location.pathname.startsWith("/api/login")) {
          window.location.href = "/api/login";
        }
      } catch (e) {
        // ignore in non-browser contexts
      }
    }
    return Promise.reject(err);
  }
);

export default api;
