import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { pedido, sessao } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora/adoption-requests";
const telefone = "00900000001";

test("US-09: busca, exporta e apaga sem o telefone na URL nem no console", async ({ page }) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));

  const items = [pedido(), pedido({ id: "p2", animal_nome: "Farofa", situacao: "recusado" })];
  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao() } },
    [`POST ${base}/search`]: { body: { data: items } },
    [`POST ${base}/export`]: { body: { controladora: "ONG Exemplo Aurora", data: items } },
    [`DELETE ${base}/p1`]: { status: 204 },
    [`DELETE ${base}/p2`]: { status: 204 },
  });

  await page.goto("/ong-aurora/interessados/titular");
  await check(page, "titular-inicial");
  await page.getByLabel("Telefone com DDD").fill(telefone);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("heading", { name: "2 pedidos encontrados" })).toBeVisible();
  await check(page, "titular-resultado");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar dados (JSON)" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^interessado-\d{4}-\d{2}-\d{2}\.json$/);
  const exported = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(exported.controladora).toBe("ONG Exemplo Aurora");
  expect(exported.data).toHaveLength(2);

  await page.getByRole("button", { name: "Apagar todos" }).click();
  await check(page, "titular-confirmar");
  await page.getByRole("button", { name: "Apagar 2 pedidos" }).click();
  await expect(page.getByText("Os dados deste interessado foram apagados.")).toBeVisible();
  await check(page, "titular-apagado");

  expect(urls.filter((url) => url.includes(telefone))).toEqual([]);
  expect(logs.filter((line) => line.includes(telefone))).toEqual([]);
  expect(page.url()).not.toContain(telefone);
});
