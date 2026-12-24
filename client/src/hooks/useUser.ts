import { useMutation } from "@tanstack/react-query";
import { userService } from "@/services/user.service";
import { useAuthStore } from "@/store/auth.store";
import { useLogout } from "./useAuth";

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: userService.updateProfile,
    onSuccess: (user) => setUser(user),
  });
}

export const useChangePassword = () =>
  useMutation({ mutationFn: userService.changePassword });

export function useDeleteAccount() {
  const logout = useLogout();
  return useMutation({
    mutationFn: userService.deleteAccount,
    onSuccess: logout,
  });
}
