import { useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, Pencil, Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import Spinner from "@/components/ui/Spinner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import WorkspaceFormModal from "@/components/workspaces/WorkspaceFormModal";
import { useDeleteWorkspace, useWorkspaces } from "@/hooks/useWorkspaces";
import { useProjects } from "@/hooks/useProjects";
import type { Workspace } from "@/types";

export default function WorkspacesPage() {
  const workspaces = useWorkspaces();
  const projects = useProjects();
  const remove = useDeleteWorkspace();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Workspace | null>(null);
  const [deleting, setDeleting] = useState<Workspace | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (w: Workspace) => { setEditing(w); setFormOpen(true); };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Workspaces</h1>
          <p className="mt-1 text-sm text-slate-500">Vos espaces de travail et leurs équipes.</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Nouveau workspace</Button>
      </div>

      {workspaces.isPending ? (
        <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : workspaces.isError ? (
        <p className="py-20 text-center text-red-500">Impossible de charger les workspaces.</p>
      ) : workspaces.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="font-medium">Aucun workspace pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">Créez votre premier espace pour commencer.</p>
          <Button className="mt-4" onClick={openCreate}><Plus size={16} /> Créer un workspace</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {workspaces.data.map((w) => {
            const count = projects.data?.filter((p) => p.workspaceId === w.id).length ?? 0;
            return (
              <div key={w.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: w.color }}>
                      <FolderKanban size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{w.name}</h3>
                      <p className="text-xs text-slate-500">{count} projet{count > 1 ? "s" : ""}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEdit(w)} aria-label="Modifier" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Pencil size={15} /></button>
                    <button type="button" onClick={() => setDeleting(w)} aria-label="Supprimer" className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"><Trash2 size={15} /></button>
                  </div>
                </div>
                {w.description && <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{w.description}</p>}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {w.members.slice(0, 4).map((m) => (
                      <Avatar key={m.user.id} name={m.user.name} size={28} className="ring-2 ring-white dark:ring-slate-950" />
                    ))}
                  </div>
                  <Link to={`/app/projects?workspace=${w.id}`} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                    Voir les projets
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WorkspaceFormModal open={formOpen} onClose={() => setFormOpen(false)} workspace={editing} />
      <ConfirmDialog
        open={!!deleting}
        title="Supprimer le workspace"
        message={`« ${deleting?.name ?? ""} » et tous ses projets et tâches seront supprimés. Cette action est irréversible.`}
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
