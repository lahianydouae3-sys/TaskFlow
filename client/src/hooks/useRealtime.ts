import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { api, USE_MOCKS } from "@/lib/axios";
import { useAuthStore } from "@/store/auth.store";

const EVENTS: Record<string, string[]> = {
  "task:changed": ["tasks"],
  "project:changed": ["projects", "tasks"],
  "workspace:changed": ["workspaces", "projects", "tasks"],
  "comment:created": ["comments"],
  "notification:new": ["notifications"],
};

export function useRealtime() {
  const qc = useQueryClient();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (USE_MOCKS || !token) return;
    // Même serveur que l'API, sans le suffixe /api.
    const url = new URL(api.defaults.baseURL!, window.location.origin).origin;
    const socket = io(url, { auth: { token } });
    for (const [event, keys] of Object.entries(EVENTS)) {
      socket.on(event, () => keys.forEach((key) => qc.invalidateQueries({ queryKey: [key] })));
    }
    // Après une coupure, on recharge ce qu'on a pu manquer.
    socket.io.on("reconnect", () => void qc.invalidateQueries());
    return () => void socket.disconnect();
  }, [token, qc]);
}
