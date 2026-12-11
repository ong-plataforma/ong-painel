import { expect, test } from "@playwright/test";
import { adoptionRequest, animal, membership, session } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora/adoption-requests";

test("US-08: abre o pedido em tela própria, anota e aprova sem vazar dado pessoal", async ({
  page,
}) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));

  let current = adoptionRequest();
  const sent: unknown[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}`]: () => ({ body: { data: [current], next_cursor: null, total: 1 } }),
    [`GET ${base}?status=rejected`]: { body: { data: [], next_cursor: null, total: 0 } },
    [`GET ${base}/p1`]: () => ({ body: { data: current } }),
    "GET /ongs/ong-aurora/animals/a1": { body: { data: animal() } },
    [`PATCH ${base}/p1`]: (body) => {
      sent.push(body);
      current = { ...current, ...(body as Partial<typeof current>) };
      return { body: { data: current } };
    },
  });

  await page.goto("/ong-aurora/interessados");
  await expect(page.getByRole("link", { name: /Joana Fictícia/ })).toBeVisible();
  await expect(page.getByText("1 a 1 de 1 pedidos")).toBeVisible();
  await check(page, "interessados");

  await page.getByLabel("Situação").selectOption("rejected");
  await expect(page.getByText("Nenhum pedido nesta situação")).toBeVisible();
  await page.getByLabel("Situação").selectOption("");

  await page.getByRole("link", { name: /Joana Fictícia/ }).click();
  await expect(page).toHaveURL("/ong-aurora/interessados/p1");
  await expect(page.getByRole("heading", { name: "Joana Fictícia" })).toBeVisible();
  await expect(page.getByText("Telefone: (00) 90000-0001")).toBeVisible();
  await expect(page.getByText("Animal: Biscoito · Cachorro · cerca de 2 anos")).toBeVisible();
  await check(page, "interessados-pedido");

  await page.getByLabel("Anotação").fill("Visita no sábado.");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Pedido salvo.")).toBeVisible();

  await page.getByLabel("Situação").selectOption("approved");
  await page.getByRole("button", { name: "Salvar" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Aprovar este pedido?" });
  await expect(dialog).toContainText("Biscoito passa a adotado e sai do catálogo.");
  await check(page, "interessados-aprovar");
  expect(sent).toHaveLength(1);
  await dialog.getByRole("button", { name: "Aprovar" }).click();
  await expect(dialog).toBeHidden();
  expect(sent[1]).toEqual({ status: "approved", note: "Visita no sábado." });

  const sensitive = ["Joana", "90000", "Visita"];
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  for (const term of sensitive) {
    expect(page.url()).not.toContain(term);
    expect(urls.join()).not.toContain(term);
    expect(logs.join()).not.toContain(term);
    expect(stored).not.toContain(term);
  }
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

test("US-08: o financeiro não abre um pedido pelo link direto", async ({ page }) => {
  // Sem rota do pedido simulada: a chamada falharia o teste, então ela não pode sair.
  await mockApi(page, {
    "GET /auth/me": { body: { data: session({ ongs: [membership({ role: "finance" })] }) } },
  });

  await page.goto("/ong-aurora/interessados/p1");

  await expect(
    page.getByRole("heading", { name: "Seu perfil não permite esta área" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Joana Fictícia" })).toHaveCount(0);
});
