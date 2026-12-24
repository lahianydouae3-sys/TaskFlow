import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { USE_MOCKS } from "@/lib/axios";

const points = [
  "Kanban, liste, calendrier et Gantt",
  "Espaces de travail et équipes",
  "Notifications et recherche globale",
];

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between bg-gradient-to-br from-indigo-600 to-violet-700 p-12 text-white lg:flex">
        <Logo />
        <div>
          <h2 className="text-3xl font-bold leading-tight">
            Organisez vos projets,
            <br />
            livrez plus vite.
          </h2>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-indigo-100">
                <CheckCircle2 size={18} />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">© {new Date().getFullYear()} TaskFlow</p>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <div className="lg:invisible">
            <Logo />
          </div>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-md">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
            {USE_MOCKS && (
              <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                Mode démo : les données sont simulées dans votre navigateur,
                aucun serveur n’est connecté.
              </p>
            )}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
