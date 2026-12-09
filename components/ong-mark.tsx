import { accentStyle } from "@/lib/contraste";

/** Logo da ONG ou, sem logo, a inicial sobre a cor dela. Decorativo: o nome vem ao lado. */
export function OngMark({
  nome,
  cor,
  logoUrl,
}: {
  nome: string;
  cor: string;
  logoUrl: string | null;
}) {
  if (logoUrl) {
    return <img src={logoUrl} alt="" className="size-10 flex-none rounded-box object-cover" />;
  }

  return (
    <span
      aria-hidden="true"
      style={accentStyle(cor)}
      className="grid size-10 flex-none place-items-center rounded-box bg-accent font-bold text-accent-foreground"
    >
      {nome
        .replace(/^ONG\s+/i, "")
        .charAt(0)
        .toUpperCase()}
    </span>
  );
}
