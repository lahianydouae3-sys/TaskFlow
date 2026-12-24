import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-bold text-indigo-600">404</p>
      <h1 className="text-xl font-semibold">Page introuvable</h1>
      <p className="text-slate-500">Cette page n’existe pas ou a été déplacée.</p>
      <Link to="/">
        <Button>Retour à l’accueil</Button>
      </Link>
    </div>
  );
}
