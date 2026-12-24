import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memberService } from "@/services/member.service";
import type { InviteInput } from "@/schemas/member.schema";
import type { Role } from "@/types";

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["workspaces"] });
    qc.invalidateQueries({ queryKey: ["projects"] });
    qc.invalidateQueries({ queryKey: ["tasks"] });
  };
}

export function useInviteMember(workspaceId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: InviteInput) => memberService.invite(workspaceId, input),
    onSuccess: refresh,
  });
}

export function useUpdateMemberRole(workspaceId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: Role }) =>
      memberService.updateRole(workspaceId, userId, role),
    onSuccess: refresh,
  });
}

export function useRemoveMember(workspaceId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (userId: string) => memberService.remove(workspaceId, userId),
    onSuccess: refresh,
  });
}
