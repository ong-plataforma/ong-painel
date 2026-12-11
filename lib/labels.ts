import type {
  AdoptionRequestStatus,
  Animal,
  AnimalSex,
  AnimalSize,
  AnimalSpecies,
  AnimalStatus,
  PublicationStatus,
} from "@/lib/api/schemas";

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

export const SPECIES: Record<AnimalSpecies, string> = {
  dog: "Cachorro",
  cat: "Gato",
  other: "Outro",
};

export const SEX: Record<AnimalSex, string> = {
  male: "Macho",
  female: "Fêmea",
};

export const SIZE: Record<AnimalSize, string> = {
  small: "Pequeno",
  medium: "Médio",
  large: "Grande",
};

export const ANIMAL_STATUS: Record<AnimalStatus, string> = {
  available: "Disponível",
  treatment: "Em tratamento",
  adopted: "Adotado",
};

export const PUBLICATION: Record<PublicationStatus, { label: string; tone: Tone }> = {
  draft: { label: "Rascunho", tone: "neutral" },
  review: { label: "Em análise", tone: "info" },
  published: { label: "Publicado", tone: "success" },
};

const ANIMAL_STATUS_TONE: Record<AnimalStatus, Tone> = {
  available: "success",
  treatment: "warning",
  adopted: "info",
};

/** Um selo por animal na lista: enquanto não está publicado, vale a publicação. */
export function animalBadge({ publication, status }: Animal): { label: string; tone: Tone } {
  return publication === "published"
    ? { label: ANIMAL_STATUS[status], tone: ANIMAL_STATUS_TONE[status] }
    : // Na lista, "Em análise" é aviso (T04); nas telas de análise, informação (T06).
      { ...PUBLICATION[publication], tone: publication === "review" ? "warning" : "neutral" };
}

export const ADOPTION_REQUEST_STATUS: Record<AdoptionRequestStatus, { label: string; tone: Tone }> =
  {
    new: { label: "Novo", tone: "info" },
    contacted: { label: "Em conversa", tone: "warning" },
    approved: { label: "Aprovado", tone: "success" },
    rejected: { label: "Recusado", tone: "neutral" },
  };

/** "Cão · macho · porte médio · cerca de 2 anos" */
export function animalSummary(animal: Animal): string {
  return [
    SPECIES[animal.species] ?? animal.species,
    (SEX[animal.sex] ?? animal.sex).toLowerCase(),
    `porte ${(SIZE[animal.size] ?? animal.size).toLowerCase()}`,
    animal.approximate_age,
  ]
    .filter(Boolean)
    .join(" · ");
}
