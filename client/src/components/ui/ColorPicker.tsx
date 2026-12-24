import { Check } from "lucide-react";
import { colorPresets } from "@/lib/colors";

export default function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Couleur</p>
      <div className="flex flex-wrap gap-2">
        {colorPresets.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Couleur ${c}`}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white"
          >
            {value === c && <Check size={16} strokeWidth={3} />}
          </button>
        ))}
      </div>
    </div>
  );
}
