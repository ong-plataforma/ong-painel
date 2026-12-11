import { cn } from "@/lib/cn";
import { brandStyle } from "@/lib/contraste";

/** Logo da ONG ou, sem logo, um quadrado liso na cor dela (como no catálogo). Decorativo: o nome vem ao lado. */
export function OngMark({
  color,
  logoUrl,
  className,
}: {
  color: string;
  logoUrl: string | null;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className={cn("size-10 flex-none rounded-md object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={brandStyle(color)}
      className={cn("ong-brand size-10 flex-none rounded-md bg-accent", className)}
    />
  );
}
