import { z } from "zod";
import type { components } from "./schema";

type Contract = components["schemas"];

/** Respostas simples vêm dentro de `data`. */
export const envelope = <T>(schema: z.ZodType<T>) =>
  z.object({ data: schema }).transform((body) => body.data);

export const perfilSchema = z.enum(["coordenacao", "cuidado", "financeiro"]) satisfies z.ZodType<
  Contract["Perfil"]
>;

export const sessaoSchema = z.object({
  nome: z.string(),
  email: z.string(),
  ongs: z.array(
    z.object({
      slug: z.string(),
      nome: z.string(),
      cor: z.string(),
      logo_url: z.string().nullable(),
      perfil: perfilSchema,
    }),
  ),
}) satisfies z.ZodType<Contract["Sessao"]>;

export const statusSchema = z.enum(["disponivel", "tratamento", "adotado"]) satisfies z.ZodType<
  Contract["Status"]
>;

export const publicacaoSchema = z.enum(["rascunho", "analise", "publicado"]) satisfies z.ZodType<
  Contract["Publicacao"]
>;

export const situacaoSchema = z.enum([
  "novo",
  "conversa",
  "aprovado",
  "recusado",
]) satisfies z.ZodType<Contract["Situacao"]>;

export const animalSchema = z.object({
  id: z.string(),
  nome: z.string(),
  especie: z.string(),
  sexo: z.string(),
  porte: z.string(),
  idade_aproximada: z.string().nullable(),
  historia: z.string().nullable(),
  status: statusSchema,
  publicacao: publicacaoSchema,
  motivo_devolucao: z.string().nullable(),
  publicado_em: z.string().nullable(),
  fotos: z.array(z.object({ id: z.string(), url: z.string() })),
}) satisfies z.ZodType<Contract["Animal"]>;

export const pedidoSchema = z.object({
  id: z.string(),
  animal_id: z.string(),
  animal_nome: z.string(),
  nome: z.string(),
  telefone: z.string(),
  situacao: situacaoSchema,
  anotacao: z.string().nullable(),
  criado_em: z.string(),
  encerrado_em: z.string().nullable(),
}) satisfies z.ZodType<Contract["Pedido"]>;

/** Página de lista com cursor. */
export const page = <T>(item: z.ZodType<T>) =>
  z.object({ data: z.array(item), next_cursor: z.string().nullable() });

export type Animal = z.infer<typeof animalSchema>;
export type Pedido = z.infer<typeof pedidoSchema>;
export type Status = z.infer<typeof statusSchema>;
export type Publicacao = z.infer<typeof publicacaoSchema>;
export type Situacao = z.infer<typeof situacaoSchema>;
export type Perfil = z.infer<typeof perfilSchema>;
export type Sessao = z.infer<typeof sessaoSchema>;
export type Vinculo = Sessao["ongs"][number];
