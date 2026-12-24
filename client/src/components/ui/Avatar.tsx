import { cn } from "@/lib/utils";

const palette = [
  "bg-indigo-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-violet-500",
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export default function Avatar({
  name,
  src,
  size = 36,
  className,
}: {
  name: string;
  src?: string;
  size?: number;
  className?: string;
}) {
  const color = palette[name.length % palette.length];
  const style = { width: size, height: size, fontSize: size * 0.4 };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        style={style}
        className={cn("rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      style={style}
      title={name}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white",
        color,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
