import { Link } from "react-router-dom";
import { Check } from "lucide-react";

export default function Logo({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <Check size={18} strokeWidth={3} />
      </span>
      <span className="text-lg font-bold tracking-tight">TaskFlow</span>
    </Link>
  );
}
