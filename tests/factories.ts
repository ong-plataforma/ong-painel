import type { Animal, Pedido, Sessao, Vinculo } from "@/lib/api/schemas";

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

// Imagem de 1 px embutida: os testes não buscam arquivo nenhum.
export const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqK/3AwAC8AF/xE+ihAAAAABJRU5ErkJggg==";

export const animal = (extra: Partial<Animal> = {}): Animal => ({
  id: "a1",
  nome: "Biscoito",
  especie: "cao",
  sexo: "macho",
  porte: "medio",
  idade_aproximada: "cerca de 2 anos",
  historia: "Gosta de passear.",
  status: "disponivel",
  publicacao: "rascunho",
  motivo_devolucao: null,
  publicado_em: null,
  fotos: [{ id: "f1", url: PIXEL }],
  ...extra,
});

export const pedido = (extra: Partial<Pedido> = {}): Pedido => ({
  id: "p1",
  animal_id: "a1",
  animal_nome: "Biscoito",
  nome: "Joana Fictícia",
  telefone: "00900000001",
  situacao: "novo",
  anotacao: null,
  criado_em: "2026-12-07T17:20:00Z",
  encerrado_em: null,
  ...extra,
});
