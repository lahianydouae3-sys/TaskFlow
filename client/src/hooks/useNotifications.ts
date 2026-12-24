import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notification.service";

export const useNotifications = () =>
  useQuery({ queryKey: ["notifications"], queryFn: notificationService.list });

function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["notifications"] });
}

export function useMarkRead() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: notificationService.markRead, onSuccess: refresh });
}

export function useMarkAllRead() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: notificationService.markAllRead, onSuccess: refresh });
}

export function useDeleteNotification() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: notificationService.remove, onSuccess: refresh });
}
