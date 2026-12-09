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

export const membroSchema = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
  perfil: perfilSchema,
}) satisfies z.ZodType<Contract["Membro"]>;

export const conviteSchema = z.object({
  id: z.string(),
  email: z.string(),
  perfil: perfilSchema,
  expira_em: z.string(),
}) satisfies z.ZodType<Contract["Convite"]>;

/** Resposta de `invitations/show` (descrita só na rota do contrato). */
export const conviteInfoSchema = z.object({
  ong_nome: z.string(),
  email: z.string(),
  perfil: perfilSchema,
  precisa_senha: z.boolean(),
});

export const ongSchema = z.object({
  slug: z.string(),
  nome: z.string(),
  cor: z.string(),
  logo_url: z.string().nullable(),
  whatsapp: z.string().nullable(),
  email_privacidade: z.string().nullable(),
  chave_pix: z.string().nullable(),
  tipo_chave_pix: z.enum(["cnpj", "aleatoria"]).nullable(),
}) satisfies z.ZodType<Contract["Ong"]>;

export const trocaPixSchema = z.object({
  usuario_nome: z.string().nullable(),
  chave_anterior: z.string().nullable(),
  chave_nova: z.string(),
  criado_em: z.string(),
});

export const campanhaSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  descricao: z.string().nullable(),
  meta_centavos: z.number().int(),
  arrecadado_centavos: z.number().int(),
  ativa: z.boolean(),
}) satisfies z.ZodType<Contract["Campanha"]>;

/** Página de lista com cursor. */
export const page = <T>(item: z.ZodType<T>) =>
  z.object({ data: z.array(item), next_cursor: z.string().nullable() });

export type Membro = z.infer<typeof membroSchema>;
export type Ong = z.infer<typeof ongSchema>;
export type Campanha = z.infer<typeof campanhaSchema>;
export type Animal = z.infer<typeof animalSchema>;
export type Pedido = z.infer<typeof pedidoSchema>;
export type Status = z.infer<typeof statusSchema>;
export type Publicacao = z.infer<typeof publicacaoSchema>;
export type Situacao = z.infer<typeof situacaoSchema>;
export type Perfil = z.infer<typeof perfilSchema>;
export type Sessao = z.infer<typeof sessaoSchema>;
export type Vinculo = Sessao["ongs"][number];
