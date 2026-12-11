import type {
  AdoptionRequest,
  Animal,
  Campaign,
  Member,
  Membership,
  Ong,
  Session,
} from "@/lib/api/schemas";

// Só dados fictícios.
export const membership = (extra: Partial<Membership> = {}): Membership => ({
  slug: "ong-aurora",
  name: "ONG Exemplo Aurora",
  color: "#0F766E",
  logo_url: null,
  role: "coordinator",
  ...extra,
});

export const session = (extra: Partial<Session> = {}): Session => ({
  name: "Marina Exemplo",
  email: "marina@exemplo.org",
  expires_in_seconds: 7200,
  ongs: [membership()],
  ...extra,
});

// Imagem de 1 px embutida: os testes não buscam arquivo nenhum.
export const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqK/3AwAC8AF/xE+ihAAAAABJRU5ErkJggg==";

export const animal = (extra: Partial<Animal> = {}): Animal => ({
  id: "a1",
  name: "Biscoito",
  species: "dog",
  sex: "male",
  size: "medium",
  approximate_age: "cerca de 2 anos",
  story: "Gosta de passear.",
  status: "available",
  publication: "draft",
  return_reason: null,
  published_at: null,
  neutered: null,
  vaccinated: null,
  special_needs: null,
  temperament: null,
  version: "v1",
  photos: [{ id: "f1", url: PIXEL, thumbnail_url: PIXEL, alt: null, is_cover: true }],
  ...extra,
});

export const adoptionRequest = (extra: Partial<AdoptionRequest> = {}): AdoptionRequest => ({
  id: "p1",
  animal_id: "a1",
  animal_name: "Biscoito",
  name: "Joana Fictícia",
  phone: "00900000001",
  status: "new",
  note: null,
  created_at: "2026-12-07T17:20:00Z",
  closed_at: null,
  ...extra,
});

export const member = (extra: Partial<Member> = {}): Member => ({
  id: "m1",
  name: "Marina Exemplo",
  email: "marina@exemplo.org",
  role: "coordinator",
  ...extra,
});

export const fullOng = (extra: Partial<Ong> = {}): Ong => ({
  slug: "ong-aurora",
  name: "ONG Exemplo Aurora",
  color: "#0f766e",
  logo_url: null,
  whatsapp: "5500900000000",
  privacy_email: "privacidade@exemplo.org",
  pix_key: "00000000-0000-4000-8000-000000000002",
  pix_key_type: "random",
  ...extra,
});

export const campaign = (extra: Partial<Campaign> = {}): Campaign => ({
  id: "c1",
  title: "Ração do inverno",
  description: "Ração para três meses de abrigo.",
  goal_cents: 300000,
  raised_cents: 125000,
  active: true,
  ...extra,
});
