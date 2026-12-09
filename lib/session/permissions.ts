import type { Perfil } from "@/lib/api/schemas";

export const PERFIL_LABEL: Record<Perfil, string> = {
  coordenacao: "Coordenação",
  cuidado: "Cuidado e saúde",
  financeiro: "Financeiro",
};

type Section = { path: string; label: string; perfis: Perfil[] };

/** Menu e permissão de tela. A autorização de verdade é da API. */
export const SECTIONS: Section[] = [
  { path: "animais", label: "Animais", perfis: ["coordenacao", "cuidado"] },
  { path: "analise", label: "Análise", perfis: ["coordenacao"] },
  { path: "interessados", label: "Interessados", perfis: ["coordenacao", "cuidado"] },
  { path: "pessoas", label: "Pessoas", perfis: ["coordenacao"] },
  { path: "marca", label: "Marca da ONG", perfis: ["coordenacao"] },
  { path: "pix", label: "Pix", perfis: ["coordenacao", "financeiro"] },
  { path: "campanhas", label: "Campanhas", perfis: ["coordenacao", "financeiro"] },
];

export function menuFor(perfil: Perfil): Section[] {
  return SECTIONS.filter((section) => section.perfis.includes(perfil));
}

export function homeFor(slug: string, perfil: Perfil): string {
  return `/${slug}/${menuFor(perfil)[0].path}`;
}

/** `path` é o caminho dentro da ONG, sem o slug (ex.: `animais/novo`). */
export function canOpen(perfil: Perfil, path: string): boolean {
  if (path === "interessados/titular") return perfil === "coordenacao";
  const section = SECTIONS.find((s) => s.path === path.split("/")[0]);
  return section ? section.perfis.includes(perfil) : true;
}
