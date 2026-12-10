import { cn } from "@/lib/cn";
import { brandStyle } from "@/lib/contraste";

/** Logo da ONG ou, sem logo, a inicial sobre a cor dela. Decorativo: o nome vem ao lado. */
export function OngMark({
  name,
  color,
  logoUrl,
  className,
}: {
  name: string;
  color: string;
  logoUrl: string | null;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className={cn("size-10 flex-none rounded-box object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={brandStyle(color)}
      className={cn(
        "ong-brand grid size-10 flex-none place-items-center rounded-box bg-accent font-bold text-accent-foreground",
        className,
      )}
    >
      {name
        .replace(/^ONG\s+/i, "")
        .charAt(0)
        .toUpperCase()}
    </span>
  );
}
