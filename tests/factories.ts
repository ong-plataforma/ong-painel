import type { Animal, Campanha, Membro, Ong, Pedido, Sessao, Vinculo } from "@/lib/api/schemas";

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

export const membro = (extra: Partial<Membro> = {}): Membro => ({
  id: "m1",
  nome: "Marina Exemplo",
  email: "marina@exemplo.org",
  perfil: "coordenacao",
  ...extra,
});

export const ongCompleta = (extra: Partial<Ong> = {}): Ong => ({
  slug: "ong-aurora",
  nome: "ONG Exemplo Aurora",
  cor: "#0f766e",
  logo_url: null,
  whatsapp: "5500900000000",
  email_privacidade: "privacidade@exemplo.org",
  chave_pix: "00000000-0000-4000-8000-000000000002",
  tipo_chave_pix: "aleatoria",
  ...extra,
});

export const campanha = (extra: Partial<Campanha> = {}): Campanha => ({
  id: "c1",
  titulo: "Ração do inverno",
  descricao: "Ração para três meses de abrigo.",
  meta_centavos: 300000,
  arrecadado_centavos: 125000,
  ativa: true,
  ...extra,
});
