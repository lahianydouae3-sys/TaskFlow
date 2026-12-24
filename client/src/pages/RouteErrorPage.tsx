import { Link, useRouteError } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button";

export default function RouteErrorPage() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : "Une erreur inattendue est survenue.";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/15">
        <TriangleAlert size={26} />
      </span>
      <h1 className="text-xl font-semibold">Oups, quelque chose s’est mal passé</h1>
      <p className="max-w-md text-sm text-slate-500">{message}</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => window.location.reload()}>Recharger la page</Button>
        <Link to="/"><Button>Accueil</Button></Link>
      </div>
    </div>
  );
}
