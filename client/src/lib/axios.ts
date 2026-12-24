import axios from "axios";
import { useAuthStore } from "@/store/auth.store";

// true = les services utilisent les mock data. En Phase 3 on passe à false.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5000/api",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("taskflow-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export const USE_AUTH_MOCKS = USE_MOCKS && import.meta.env.VITE_USE_AUTH_MOCKS !== "false";

// Afficher le message du serveur au lieu du message générique d'Axios
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message;
    if (message) error.message = message;
    // Token expiré ou révoqué : retour à la connexion (sauf pour le formulaire de login lui-même).
    if (error.response?.status === 401 && !error.config?.url?.startsWith("/auth/login")) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  },
);