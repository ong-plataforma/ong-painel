import type { Role } from "@/lib/api/schemas";

export const ROLE_LABEL: Record<Role, string> = {
  coordinator: "Coordenação",
  care: "Cuidado e saúde",
  finance: "Financeiro",
};

type Section = { path: string; label: string; roles: Role[] };

/** Menu e permissão de tela. A autorização de verdade é da API. */
export const SECTIONS: Section[] = [
  { path: "animais", label: "Animais", roles: ["coordinator", "care"] },
  { path: "analise", label: "Análise", roles: ["coordinator"] },
  { path: "interessados", label: "Interessados", roles: ["coordinator", "care"] },
  { path: "pessoas", label: "Pessoas", roles: ["coordinator"] },
  { path: "marca", label: "Marca da ONG", roles: ["coordinator"] },
  { path: "pix", label: "Pix", roles: ["coordinator", "finance"] },
  { path: "campanhas", label: "Campanhas", roles: ["coordinator", "finance"] },
];

export function menuFor(role: Role): Section[] {
  return SECTIONS.filter((section) => section.roles.includes(role));
}

export function homeFor(slug: string, role: Role): string {
  return `/${slug}/${menuFor(role)[0].path}`;
}

/** `path` é o caminho dentro da ONG, sem o slug (ex.: `animais/novo`). */
export function canOpen(role: Role, path: string): boolean {
  if (path === "interessados/titular") return role === "coordinator";
  const section = SECTIONS.find((s) => s.path === path.split("/")[0]);
  return section ? section.roles.includes(role) : true;
}
