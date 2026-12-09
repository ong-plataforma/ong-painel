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

export type Perfil = z.infer<typeof perfilSchema>;
export type Sessao = z.infer<typeof sessaoSchema>;
export type Vinculo = Sessao["ongs"][number];
