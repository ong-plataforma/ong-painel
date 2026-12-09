import type { Sessao, Vinculo } from "@/lib/api/schemas";

// Só dados fictícios.
export const vinculo = (extra: Partial<Vinculo> = {}): Vinculo => ({
  slug: "ong-aurora",
  nome: "ONG Exemplo Aurora",
  cor: "#0F766E",
  logo_url: null,
  perfil: "coordenacao",
  ...extra,
});

export const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  nome: "Marina Exemplo",
  email: "marina@exemplo.org",
  ongs: [vinculo()],
  ...extra,
});
