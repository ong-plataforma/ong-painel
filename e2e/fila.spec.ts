import { expect, test } from "@playwright/test";
import { pedido, sessao, vinculo } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora/adoption-requests";

test("US-08: anota, aprova com confirmação e vê o conflito", async ({ page }) => {
  let atual = pedido();
  const enviados: unknown[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao() } },
    [`GET ${base}`]: () => ({ body: { data: [atual], next_cursor: null } }),
    [`PATCH ${base}/p1`]: (body) => {
      enviados.push(body);
      atual = { ...atual, ...(body as Partial<typeof atual>) };
      return { body: { data: atual } };
    },
  });

  await page.goto("/ong-aurora/interessados");
  await expect(page.getByRole("heading", { name: "Joana Fictícia" })).toBeVisible();
  await expect(page.getByText("(00) 90000-0001")).toBeVisible();
  await check(page, "interessados");

  await page.getByLabel("Anotação da equipe").fill("Visita no sábado.");
  await page.getByRole("button", { name: "Salvar pedido de Joana Fictícia" }).click();
  await expect(page.getByText("Pedido salvo.")).toBeVisible();

  await page.getByRole("combobox", { name: "Situação" }).selectOption("aprovado");
  await page.getByRole("button", { name: "Salvar pedido de Joana Fictícia" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Aprovar a adoção?" });
  await expect(dialog).toContainText("Biscoito passa a adotado");
  await check(page, "interessados-aprovar");
  expect(enviados).toHaveLength(1);
  await dialog.getByRole("button", { name: "Aprovar adoção" }).click();
  await expect(dialog).toBeHidden();
  expect(enviados[1]).toEqual({ situacao: "aprovado", anotacao: "Visita no sábado." });
});

test("US-08: o financeiro não vê a fila", async ({ page }) => {
  // Sem rota da fila simulada: uma chamada falharia o teste.
  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao({ ongs: [vinculo({ perfil: "financeiro" })] }) } },
  });

  await page.goto("/ong-aurora/interessados");

  await expect(
    page.getByRole("heading", { name: "Seu perfil não permite esta área" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Interessados" })).toHaveCount(0);
});
