import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Trash2, UserPlus } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import InviteMemberModal from "@/components/team/InviteMemberModal";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useRemoveMember, useUpdateMemberRole } from "@/hooks/useMembers";
import { roleLabels, roleTones } from "@/lib/labels";
import type { Member, Role } from "@/types";

export default function TeamMembersPage() {
  const workspaces = useWorkspaces();
  const [params, setParams] = useSearchParams();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);

  const selectedId = params.get("workspace") ?? workspaces.data?.[0]?.id ?? "";
  const workspace = workspaces.data?.find((w) => w.id === selectedId) ?? workspaces.data?.[0];

  const updateRole = useUpdateMemberRole(workspace?.id ?? "");
  const remove = useRemoveMember(workspace?.id ?? "");

  if (workspaces.isPending) {
    return <div className="flex justify-center py-24"><Spinner className="h-6 w-6 text-indigo-600" /></div>;
  }
  if (workspaces.isError) return <p className="py-24 text-center text-red-500">Impossible de charger l’équipe.</p>;
  if (!workspace) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="font-medium">Aucun workspace</p>
        <p className="mt-1 text-sm text-slate-500">Créez un workspace pour inviter des membres.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Équipe</h1>
          <p className="mt-1 text-sm text-slate-500">Membres et rôles de vos workspaces.</p>
        </div>
        <Button onClick={() => setInviteOpen(true)}><UserPlus size={16} /> Inviter un membre</Button>
      </div>

      <div className="max-w-xs">
        <Select aria-label="Workspace" value={workspace.id} onChange={(e) => setParams({ workspace: e.target.value })}>
          {workspaces.data.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
            <tr>
              <th className="px-4 py-3 font-medium">Membre ({workspace.members.length})</th>
              <th className="px-4 py-3 font-medium">Poste</th>
              <th className="px-4 py-3 font-medium">Rôle</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {workspace.members.map((m) => (
              <tr key={m.user.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={m.user.name} size={36} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        {m.user.name}
                        {m.pending && <Badge tone="amber">Invitation envoyée</Badge>}
                      </p>
                      <p className="truncate text-xs text-slate-500">{m.user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.user.jobTitle ?? "—"}</td>
                <td className="px-4 py-3">
                  {m.role === "owner" ? (
                    <Badge tone={roleTones.owner}>{roleLabels.owner}</Badge>
                  ) : (
                    <Select
                      aria-label={`Rôle de ${m.user.name}`}
                      value={m.role}
                      onChange={(e) => updateRole.mutate({ userId: m.user.id, role: e.target.value as Role })}
                      className="h-9 w-36"
                    >
                      {(["admin", "member", "viewer"] as const).map((r) => (
                        <option key={r} value={r}>{roleLabels[r]}</option>
                      ))}
                    </Select>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {m.role !== "owner" && (
                    <button
                      type="button"
                      onClick={() => setRemoving(m)}
                      aria-label={`Retirer ${m.user.name}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} workspaceId={workspace.id} workspaceName={workspace.name} />
      <ConfirmDialog
        open={!!removing}
        title="Retirer le membre"
        message={`${removing?.user.name ?? ""} sera retiré(e) du workspace, de ses projets et de ses tâches.`}
        confirmLabel="Retirer"
        loading={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.user.id, { onSuccess: () => setRemoving(null) })}
      />
    </div>
  );
}
