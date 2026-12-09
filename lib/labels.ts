import type { Animal, Publicacao, Situacao, Status } from "@/lib/api/schemas";

type Tone = "neutral" | "success" | "warning" | "danger";

export const ESPECIE: Record<string, string> = { cao: "Cão", gato: "Gato", outro: "Outro" };
export const SEXO: Record<string, string> = { macho: "Macho", femea: "Fêmea" };
export const PORTE: Record<string, string> = {
  pequeno: "Pequeno",
  medio: "Médio",
  grande: "Grande",
};

export const STATUS: Record<Status, string> = {
  disponivel: "Disponível",
  tratamento: "Em tratamento",
  adotado: "Adotado",
};

export const PUBLICACAO: Record<Publicacao, { label: string; tone: Tone }> = {
  rascunho: { label: "Rascunho", tone: "neutral" },
  analise: { label: "Em análise", tone: "warning" },
  publicado: { label: "Publicado", tone: "success" },
};

export const SITUACAO: Record<Situacao, { label: string; tone: Tone }> = {
  novo: { label: "Novo", tone: "warning" },
  conversa: { label: "Em conversa", tone: "neutral" },
  aprovado: { label: "Aprovado", tone: "success" },
  recusado: { label: "Recusado", tone: "danger" },
};

/** "Cão · macho · porte médio · cerca de 2 anos" */
export function animalSummary(animal: Animal): string {
  return [
    ESPECIE[animal.especie] ?? animal.especie,
    (SEXO[animal.sexo] ?? animal.sexo).toLowerCase(),
    `porte ${(PORTE[animal.porte] ?? animal.porte).toLowerCase()}`,
    animal.idade_aproximada,
  ]
    .filter(Boolean)
    .join(" · ");
}
