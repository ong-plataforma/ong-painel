import { z } from "zod";
import type { components } from "./schema";

type Contract = components["schemas"];

/** Respostas simples vêm dentro de `data`. */
export const envelope = <T>(schema: z.ZodType<T>) =>
  z.object({ data: schema }).transform((body) => body.data);

export const roleSchema = z.enum(["coordinator", "care", "finance"]) satisfies z.ZodType<
  Contract["Role"]
>;

export const sessionSchema = z.object({
  name: z.string(),
  email: z.string(),
  expires_in_seconds: z.number().int().min(0),
  ongs: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      color: z.string(),
      logo_url: z.string().nullable(),
      role: roleSchema,
    }),
  ),
}) satisfies z.ZodType<Contract["Session"]>;

export const animalStatusSchema = z.enum(["available", "treatment", "adopted"]) satisfies z.ZodType<
  Contract["AnimalStatus"]
>;

export const publicationStatusSchema = z.enum(["draft", "review", "published"]) satisfies z.ZodType<
  Contract["PublicationStatus"]
>;

export const adoptionRequestStatusSchema = z.enum([
  "new",
  "contacted",
  "approved",
  "rejected",
]) satisfies z.ZodType<Contract["AdoptionRequestStatus"]>;

export const animalSpeciesSchema = z.enum(["dog", "cat", "other"]) satisfies z.ZodType<
  Contract["AnimalSpecies"]
>;

export const animalSexSchema = z.enum(["male", "female"]) satisfies z.ZodType<
  Contract["AnimalSex"]
>;

export const animalSizeSchema = z.enum(["small", "medium", "large"]) satisfies z.ZodType<
  Contract["AnimalSize"]
>;

export const photoSchema = z.object({
  id: z.string(),
  url: z.string(),
  thumbnail_url: z.string(),
  alt: z.string().nullable(),
  is_cover: z.boolean(),
}) satisfies z.ZodType<Contract["Photo"]>;

export const animalSchema = z.object({
  id: z.string(),
  name: z.string(),
  species: animalSpeciesSchema,
  sex: animalSexSchema,
  size: animalSizeSchema,
  approximate_age: z.string().nullable(),
  story: z.string().nullable(),
  neutered: z.boolean().nullable(),
  vaccinated: z.boolean().nullable(),
  special_needs: z.string().nullable(),
  temperament: z.string().nullable(),
  status: animalStatusSchema,
  publication: publicationStatusSchema,
  return_reason: z.string().nullable(),
  published_at: z.string().nullable(),
  version: z.string(),
  photos: z.array(photoSchema),
}) satisfies z.ZodType<Contract["Animal"]>;

export const adoptionRequestSchema = z.object({
  id: z.string(),
  animal_id: z.string(),
  animal_name: z.string(),
  name: z.string(),
  phone: z.string(),
  status: adoptionRequestStatusSchema,
  note: z.string().nullable(),
  created_at: z.string(),
  closed_at: z.string().nullable(),
}) satisfies z.ZodType<Contract["AdoptionRequest"]>;

export const memberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
}) satisfies z.ZodType<Contract["Member"]>;

export const invitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: roleSchema,
  expires_at: z.string(),
}) satisfies z.ZodType<Contract["Invitation"]>;

/** Resposta de `invitations/show` (descrita só na rota do contrato). */
export const invitationInfoSchema = z.object({
  ong_name: z.string(),
  color: z.string(),
  logo_url: z.string().nullable(),
  email: z.string(),
  role: roleSchema,
  needs_password: z.boolean(),
});

export const ongSchema = z.object({
  slug: z.string(),
  name: z.string(),
  color: z.string(),
  logo_url: z.string().nullable(),
  whatsapp: z.string().nullable(),
  privacy_email: z.string().nullable(),
  pix_key: z.string().nullable(),
  pix_key_type: z.enum(["cnpj", "random"]).nullable(),
}) satisfies z.ZodType<Contract["Ong"]>;

export const pixChangeSchema = z.object({
  user_name: z.string().nullable(),
  previous_key: z.string().nullable(),
  new_key: z.string(),
  created_at: z.string(),
});

export const campaignSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  goal_cents: z.number().int(),
  raised_cents: z.number().int(),
  active: z.boolean(),
}) satisfies z.ZodType<Contract["Campaign"]>;

/** Página de lista com cursor. */
export const page = <T>(item: z.ZodType<T>) =>
  z.object({ data: z.array(item), next_cursor: z.string().nullable() });

/** A lista de animais também traz o total do filtro, somando todas as páginas. */
export const animalPageSchema = page(animalSchema).extend({ total: z.number().int().min(0) });

/** A fila de pedidos traz o total do filtro, como a lista de animais. */
export const adoptionRequestPageSchema = page(adoptionRequestSchema).extend({
  total: z.number().int().min(0),
});

export type Member = z.infer<typeof memberSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type InvitationInfo = z.infer<typeof invitationInfoSchema>;
export type Ong = z.infer<typeof ongSchema>;
export type Campaign = z.infer<typeof campaignSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type Animal = z.infer<typeof animalSchema>;
export type AnimalSpecies = z.infer<typeof animalSpeciesSchema>;
export type AnimalSex = z.infer<typeof animalSexSchema>;
export type AnimalSize = z.infer<typeof animalSizeSchema>;
export type AdoptionRequest = z.infer<typeof adoptionRequestSchema>;
export type AnimalStatus = z.infer<typeof animalStatusSchema>;
export type PublicationStatus = z.infer<typeof publicationStatusSchema>;
export type AdoptionRequestStatus = z.infer<typeof adoptionRequestStatusSchema>;
export type Role = z.infer<typeof roleSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Membership = Session["ongs"][number];
