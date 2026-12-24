import type { User } from "@/types";

export default function MemberPicker({
  label,
  users,
  value,
  onChange,
}: {
  label: string;
  users: User[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">{label}</legend>
      {users.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun membre disponible.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {users.map((u) => (
            <label key={u.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={value.includes(u.id)}
                onChange={() => toggle(u.id)}
                className="h-4 w-4 accent-indigo-600"
              />
              {u.name}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
