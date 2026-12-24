import { Link, useSearchParams } from "react-router-dom";
import { FolderKanban, Search } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { useSearch } from "@/hooks/useSearch";
import { useProjects } from "@/hooks/useProjects";
import { priorityLabels, priorityTones, projectStatusLabels, roleLabels, statusLabels } from "@/lib/labels";

const card = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950";

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const search = useSearch(q);
  const projects = useProjects();

  const projectName = (id: string) => projects.data?.find((p) => p.id === id)?.name ?? "";
  const data = search.data;
  const total = data ? data.projects.length + data.tasks.length + data.members.length : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recherche</h1>
        <p className="mt-1 text-sm text-slate-500">Projets, tâches et membres de tous vos workspaces.</p>
      </div>

      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
          placeholder="Rechercher…"
          className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {q.trim().length < 2 ? (
        <p className="py-12 text-center text-sm text-slate-500">Saisissez au moins 2 caractères pour lancer la recherche.</p>
      ) : search.isPending ? (
        <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-indigo-600" /></div>
      ) : search.isError ? (
        <p className="py-12 text-center text-red-500">La recherche a échoué. Réessayez.</p>
      ) : total === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="font-medium">Aucun résultat pour « {q} »</p>
          <p className="mt-1 text-sm text-slate-500">Vérifiez l’orthographe ou essayez un autre mot.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {data!.projects.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 font-semibold">Projets ({data!.projects.length})</h2>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {data!.projects.map((p) => (
                  <li key={p.id}>
                    <Link to={`/app/projects/${p.id}`} className="flex items-center gap-3 py-3 hover:text-indigo-600">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: p.color }}>
                        <FolderKanban size={15} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                      <Badge>{projectStatusLabels[p.status]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data!.tasks.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 font-semibold">Tâches ({data!.tasks.length})</h2>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {data!.tasks.map((t) => (
                  <li key={t.id}>
                    <Link to={`/app/tasks/${t.id}`} className="flex items-center gap-3 py-3 hover:text-indigo-600">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="truncate text-xs text-slate-500">{projectName(t.projectId)} · {statusLabels[t.status]}</p>
                      </div>
                      <Badge tone={priorityTones[t.priority]}>{priorityLabels[t.priority]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data!.members.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 font-semibold">Membres ({data!.members.length})</h2>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {data!.members.map((m) => (
                  <li key={`${m.workspaceId}-${m.user.id}`}>
                    <Link to={`/app/team?workspace=${m.workspaceId}`} className="flex items-center gap-3 py-3 hover:text-indigo-600">
                      <Avatar name={m.user.name} size={32} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{m.user.name}</p>
                        <p className="truncate text-xs text-slate-500">{m.user.email} · {m.workspaceName}</p>
                      </div>
                      <Badge>{roleLabels[m.role]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
