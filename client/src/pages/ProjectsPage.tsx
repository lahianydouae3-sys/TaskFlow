import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ProjectCard from "@/components/projects/ProjectCard";
import ProjectFormModal from "@/components/projects/ProjectFormModal";
import { useDeleteProject, useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { projectStatusLabels } from "@/lib/labels";
import type { Project } from "@/types";

export default function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const projects = useProjects();
  const tasks = useTasks();
  const workspaces = useWorkspaces();
  const remove = useDeleteProject();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const workspaceFilter = params.get("workspace") ?? "";

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (p: Project) => { setEditing(p); setFormOpen(true); };

  const filtered = (projects.data ?? []).filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (!status || p.status === status) &&
      (!workspaceFilter || p.workspaceId === workspaceFilter),
  );

  const setWorkspace = (value: string) => {
    if (value) setParams({ workspace: value });
    else setParams({});
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projets</h1>
          <p className="mt-1 text-sm text-slate-500">Tous vos projets, tous workspaces confondus.</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Nouveau projet</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par nom…"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Select aria-label="Workspace" value={workspaceFilter} onChange={(e) => setWorkspace(e.target.value)}>
          <option value="">Tous les workspaces</option>
          {workspaces.data?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </Select>
        <Select aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(projectStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>

      {projects.isPending ? (
        <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : projects.isError ? (
        <p className="py-20 text-center text-red-500">Impossible de charger les projets.</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="font-medium">Aucun projet trouvé</p>
          <p className="mt-1 text-sm text-slate-500">Modifiez vos filtres ou créez un nouveau projet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const ws = workspaces.data?.find((w) => w.id === p.workspaceId);
            const members = (ws?.members ?? []).filter((m) => p.memberIds.includes(m.user.id)).map((m) => m.user);
            return (
              <ProjectCard
                key={p.id}
                project={p}
                workspaceName={ws?.name ?? ""}
                tasks={(tasks.data ?? []).filter((t) => t.projectId === p.id)}
                members={members}
                onEdit={() => openEdit(p)}
                onDelete={() => setDeleting(p)}
              />
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={editing}
        defaultWorkspaceId={workspaceFilter || undefined}
      />
      <ConfirmDialog
        open={!!deleting}
        title="Supprimer le projet"
        message={`« ${deleting?.name ?? ""} » et toutes ses tâches seront supprimés. Cette action est irréversible.`}
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
