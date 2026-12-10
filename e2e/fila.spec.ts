import { expect, test } from "@playwright/test";
import { adoptionRequest, membership, session } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora/adoption-requests";

test("US-08: anota, aprova com confirmação e vê o conflito", async ({ page }) => {
  let current = adoptionRequest();
  const sent: unknown[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}`]: () => ({ body: { data: [current], next_cursor: null } }),
    [`PATCH ${base}/p1`]: (body) => {
      sent.push(body);
      current = { ...current, ...(body as Partial<typeof current>) };
      return { body: { data: current } };
    },
  });

  await page.goto("/ong-aurora/interessados");
  await expect(page.getByRole("heading", { name: "Joana Fictícia" })).toBeVisible();
  await expect(page.getByText("(00) 90000-0001")).toBeVisible();
  await check(page, "interessados");

  await page.getByLabel("Anotação da equipe").fill("Visita no sábado.");
  await page.getByRole("button", { name: "Salvar pedido de Joana Fictícia" }).click();
  await expect(page.getByText("Pedido salvo.")).toBeVisible();

  await page.getByRole("combobox", { name: "Situação" }).selectOption("approved");
  await page.getByRole("button", { name: "Salvar pedido de Joana Fictícia" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Aprovar a adoção?" });
  await expect(dialog).toContainText("Biscoito passa a adotado");
  await check(page, "interessados-aprovar");
  expect(sent).toHaveLength(1);
  await dialog.getByRole("button", { name: "Aprovar adoção" }).click();
  await expect(dialog).toBeHidden();
  expect(sent[1]).toEqual({ status: "approved", note: "Visita no sábado." });
});

test("US-08: o financeiro não vê a fila", async ({ page }) => {
  // Sem rota da fila simulada: uma chamada falharia o teste.
  await mockApi(page, {
    "GET /auth/me": { body: { data: session({ ongs: [membership({ role: "finance" })] }) } },
  });

  await page.goto("/ong-aurora/interessados");

  await expect(
    page.getByRole("heading", { name: "Seu perfil não permite esta área" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Interessados" })).toHaveCount(0);
});
