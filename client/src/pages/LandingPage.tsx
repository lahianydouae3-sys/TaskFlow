import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  GanttChart,
  Kanban,
  List,
  Menu,
  Search,
  Users,
  X,
} from "lucide-react";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/layout/ThemeToggle";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const features = [
  { icon: Kanban, title: "Tableau Kanban", text: "Glissez-déposez vos tâches d’une colonne à l’autre en un geste." },
  { icon: List, title: "Vue liste", text: "Triez, filtrez et gérez vos tâches de façon compacte." },
  { icon: CalendarDays, title: "Calendrier", text: "Visualisez les échéances de votre équipe sur le mois." },
  { icon: GanttChart, title: "Diagramme de Gantt", text: "Planifiez la durée et l’enchaînement de vos tâches." },
  { icon: Users, title: "Travail en équipe", text: "Espaces de travail, membres et rôles pour chaque projet." },
  { icon: Bell, title: "Notifications", text: "Restez informé des assignations, commentaires et échéances." },
];

const steps = [
  { n: "1", title: "Créez un espace", text: "Regroupez vos projets et invitez votre équipe." },
  { n: "2", title: "Planifiez vos tâches", text: "Ajoutez des tâches, des priorités et des échéances." },
  { n: "3", title: "Suivez l’avancement", text: "Kanban, calendrier et Gantt pour tout piloter." },
];

const nav = [
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#comment-ca-marche", label: "Comment ça marche" },
];

const board = [
  { title: "À faire", tone: "slate" as const, cards: ["Maquettes écran login", "Rédiger le cahier des charges"] },
  { title: "En cours", tone: "indigo" as const, cards: ["Intégration du Kanban", "Revue de code"] },
  { title: "Terminé", tone: "green" as const, cards: ["Choix de la stack"] },
];

export default function LandingPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            {nav.map((l) => (
              <a key={l.href} href={l.href} className="text-sm text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <Link to="/login"><Button variant="ghost">Connexion</Button></Link>
            <Link to="/register"><Button>Commencer</Button></Link>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="space-y-1 border-t border-slate-200 px-4 py-3 dark:border-slate-800 md:hidden">
            {nav.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
                {l.label}
              </a>
            ))}
            <div className="flex gap-2 pt-2">
              <Link to="/login" className="flex-1"><Button variant="secondary" fullWidth>Connexion</Button></Link>
              <Link to="/register" className="flex-1"><Button fullWidth>Commencer</Button></Link>
            </div>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
        <Badge tone="indigo">Gestion de projets simplifiée</Badge>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Gérez vos projets et vos tâches,{" "}
          <span className="text-indigo-600">sans friction</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
          TaskFlow réunit Kanban, calendrier et Gantt dans une seule plateforme
          pensée pour les équipes qui veulent livrer à temps.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register"><Button size="lg">Créer un compte gratuit <ArrowRight size={18} /></Button></Link>
          <Link to="/login"><Button size="lg" variant="secondary">Se connecter</Button></Link>
        </div>

        <div className="mx-auto mt-16 max-w-4xl rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="ml-2 flex items-center gap-1"><Search size={12} /> Aperçu du tableau Kanban</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {board.map((col) => (
              <div key={col.title} className="rounded-xl bg-white p-3 dark:bg-slate-950">
                <div className="mb-3"><Badge tone={col.tone}>{col.title}</Badge></div>
                <div className="space-y-2">
                  {col.cards.map((c) => (
                    <div key={c} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">{c}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="fonctionnalites" className="scroll-mt-20 bg-slate-50 py-20 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold">Tout ce qu’il faut pour avancer</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-slate-600 dark:text-slate-400">
            Des vues complémentaires pour chaque façon de travailler.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="comment-ca-marche" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-bold">Comment ça marche</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">{s.n}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 px-6 py-14 text-center text-white">
          <h2 className="text-3xl font-bold">Prêt à organiser votre prochain projet ?</h2>
          <p className="mx-auto mt-3 max-w-lg text-indigo-100">Créez votre compte et commencez en quelques secondes.</p>
          <Link to="/register" className="mt-8 inline-block">
            <Button size="lg" className="!bg-white !text-indigo-700 hover:!bg-indigo-50">
              <Check size={18} /> Commencer maintenant
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo />
          <p>© {new Date().getFullYear()} TaskFlow. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
