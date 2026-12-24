import { api, USE_MOCKS } from "@/lib/axios";
import { delay } from "@/mocks/delay";
import { db } from "@/mocks/data";
import type { Notification } from "@/types";

export const notificationService = {
  async list(): Promise<Notification[]> {
    if (USE_MOCKS) {
      await delay(250);
      return [...db.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const { data } = await api.get<Notification[]>("/notifications");
    return data;
  },

  async markRead(id: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(100);
      db.notifications = db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      return;
    }
    await api.patch(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    if (USE_MOCKS) {
      await delay(200);
      db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
      return;
    }
    await api.patch("/notifications/read-all");
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCKS) {
      await delay(150);
      db.notifications = db.notifications.filter((n) => n.id !== id);
      return;
    }
    await api.delete(`/notifications/${id}`);
  },
};
