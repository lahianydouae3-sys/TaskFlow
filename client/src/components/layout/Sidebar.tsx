import { NavLink } from "react-router-dom";
import {
  Bell,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  UserCircle,
  Users,
} from "lucide-react";
import Logo from "./Logo";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { useLogout } from "@/hooks/useAuth";

const main = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/workspaces", label: "Workspaces", icon: Layers },
  { to: "/app/projects", label: "Projets", icon: FolderKanban },
  { to: "/app/team", label: "Équipe", icon: Users },
  { to: "/app/notifications", label: "Notifications", icon: Bell },
  { to: "/app/search", label: "Recherche", icon: Search },
];

const secondary = [
  { to: "/app/profile", label: "Profil", icon: UserCircle },
  { to: "/app/settings", label: "Paramètres", icon: Settings },
];

function Item({
  to,
  label,
  icon: Icon,
  end,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: typeof Bell;
  end?: boolean;
  onNavigate: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
          isActive
            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
            : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
        )
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  );
}

export default function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-950">
      <div className="px-5 py-4">
        <Logo to="/app" />
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {main.map((i) => (
          <Item key={i.to} {...i} onNavigate={onNavigate} />
        ))}
        <div className="my-3 border-t border-slate-200 dark:border-slate-800" />
        {secondary.map((i) => (
          <Item key={i.to} {...i} onNavigate={onNavigate} />
        ))}
      </nav>
      {user && (
        <div className="m-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <Avatar name={user.name} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Déconnexion"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
