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
  { path: "interessados/titular", label: "Titulares", roles: ["coordinator"] },
  { path: "pessoas", label: "Pessoas", roles: ["coordinator"] },
  { path: "marca", label: "Marca", roles: ["coordinator"] },
  { path: "pix", label: "Pix", roles: ["coordinator", "finance"] },
  { path: "campanhas", label: "Campanhas", roles: ["coordinator", "finance"] },
];

export function menuFor(role: Role): Section[] {
  return SECTIONS.filter((section) => section.roles.includes(role));
}

export function homeFor(slug: string, role: Role): string {
  return `/${slug}/${menuFor(role)[0].path}`;
}

/**
 * Seção de um caminho dentro da ONG, sem o slug (ex.: `animais/novo`). Vence a
 * mais específica: `interessados/titular` é Titulares, não Interessados.
 */
export function sectionFor(path: string): Section | undefined {
  return SECTIONS.filter((s) => path === s.path || path.startsWith(`${s.path}/`)).sort(
    (a, b) => b.path.length - a.path.length,
  )[0];
}

export function canOpen(role: Role, path: string): boolean {
  const section = sectionFor(path);
  return section ? section.roles.includes(role) : true;
}
