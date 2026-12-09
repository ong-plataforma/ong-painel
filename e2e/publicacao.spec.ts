import { expect, test } from "@playwright/test";
import type { Animal } from "../lib/api/schemas";
import { animal, sessao } from "../tests/factories";
import { check, mockApi, shot } from "./mock";

const base = "/ongs/ong-aurora/animals";

test("US-04 e US-05: cadastra, envia, devolve, reenvia e publica", async ({ page }) => {
  // Estado da API simulada, para a jornada ver o resultado de cada ação.
  let atual: Animal | null = null;
  let motivo: unknown;
  const move = (extra: Partial<Animal>) => () => {
    atual = { ...atual!, ...extra };
    return { body: { data: atual } };
  };
  const lista = (publicacao?: string) => () => ({
    body: {
      data: atual && (!publicacao || atual.publicacao === publicacao) ? [atual] : [],
      next_cursor: null,
    },
  });

  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao() } },
    [`GET ${base}`]: () => lista()(),
    [`GET ${base}?publicacao=analise`]: () => lista("analise")(),
    [`POST ${base}`]: () => {
      atual = animal({ nome: "Nuvem", sexo: "femea", fotos: [] });
      return { status: 201, body: { data: atual } };
    },
    [`GET ${base}/a1`]: () => ({ body: { data: atual } }),
    [`POST ${base}/a1/photos`]: () => ({
      ...move({ fotos: animal().fotos })(),
      status: 201,
    }),
    [`POST ${base}/a1/submit`]: () => move({ publicacao: "analise", motivo_devolucao: null })(),
    [`POST ${base}/a1/return`]: (body) => {
      motivo = body;
      return move({ publicacao: "rascunho", motivo_devolucao: "A foto está escura." })();
    },
    [`POST ${base}/a1/publish`]: () => move({ publicacao: "publicado" })(),
  });

  await page.goto("/ong-aurora/animais");
  await expect(page.getByRole("heading", { name: "Nenhum animal cadastrado" })).toBeVisible();
  await check(page, "animais-vazio");

  await page.getByRole("link", { name: "Cadastrar animal" }).click();
  await check(page, "animal-novo");
  await page.getByLabel("Nome").fill("Nuvem");
  await page.getByLabel("Sexo").selectOption("femea");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page).toHaveURL("/ong-aurora/animais/a1");

  await page.getByLabel("Adicionar foto").setInputFiles({
    name: "nuvem.png",
    mimeType: "image/png",
    buffer: Buffer.from("imagem-ficticia"),
  });
  await expect(page.getByRole("heading", { name: "Fotos (1 de 6)" })).toBeVisible();
  await check(page, "animal-rascunho");

  await page.getByRole("button", { name: "Enviar para análise" }).click();
  await expect(page.getByText("Em análise").first()).toBeVisible();

  await page.getByRole("link", { name: "Análise", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nuvem" })).toBeVisible();
  await check(page, "analise");

  await page.getByRole("button", { name: "Devolver Nuvem" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "Devolver" }).click();
  await expect(dialog.getByText("Escreva o motivo.")).toBeVisible();
  await dialog.getByLabel("Motivo").fill("A foto está escura.");
  await expect(dialog.getByText("Escreva o motivo.")).toBeHidden();
  await check(page, "analise-devolver");
  await dialog.getByRole("button", { name: "Devolver" }).click();
  await expect(page.getByRole("heading", { name: "Nada para analisar" })).toBeVisible();
  expect(motivo).toEqual({ motivo: "A foto está escura." });

  await page.getByRole("link", { name: "Animais" }).click();
  await page.getByRole("link", { name: "Abrir Nuvem" }).click();
  await expect(page.getByText("Motivo: A foto está escura.")).toBeVisible();
  await shot(page, "animal-devolvido");
  await page.getByRole("button", { name: "Enviar para análise" }).click();

  await page.getByRole("link", { name: "Análise", exact: true }).click();
  await page.getByRole("button", { name: "Publicar Nuvem" }).click();
  await expect(page.getByText("Nuvem foi publicada e já aparece no catálogo.")).toBeVisible();
  await check(page, "analise-publicado");

  await page.getByRole("link", { name: "Animais" }).click();
  await expect(page.getByText("Publicado", { exact: true }).last()).toBeVisible();
  await check(page, "animais");
});

test("US-05: conflito explica e atualiza a lista", async ({ page }) => {
  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao() } },
    [`GET ${base}?publicacao=analise`]: {
      body: { data: [animal({ publicacao: "analise" })], next_cursor: null },
    },
    [`POST ${base}/a1/publish`]: { status: 409, body: { title: "Conflito", status: 409 } },
  });

  await page.goto("/ong-aurora/analise");
  await page.getByRole("button", { name: "Publicar Biscoito" }).click();

  await expect(page.getByRole("button", { name: "Atualizar a lista" })).toBeVisible();
});
