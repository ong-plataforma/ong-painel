import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { adoptionRequest, session } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora/adoption-requests";
const phone = "00900000001";

test("US-09: busca, exporta e apaga sem o telefone na URL nem no console", async ({ page }) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));

  const items = [
    adoptionRequest(),
    adoptionRequest({ id: "p2", animal_name: "Farofa", status: "rejected" }),
  ];
  const types: Record<string, string> = {
    pdf: "application/pdf",
    json: "application/json",
    csv: "text/csv; charset=UTF-8",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  let broken = true;
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`POST ${base}/search`]: { body: { data: items } },
    [`POST ${base}/export`]: (body) => {
      if (broken) return { status: 500, body: { title: "Erro", status: 500 } };
      const { format } = body as { format: string };
      return {
        file: {
          contentType: types[format],
          name: `dados-do-interessado.${format}`,
          content: `arquivo ${format}`,
        },
      };
    },
    [`DELETE ${base}/p1`]: { status: 204 },
    [`DELETE ${base}/p2`]: { status: 204 },
  });

  await page.goto("/ong-aurora/interessados/titular");
  await check(page, "titular-inicial");
  await page.getByLabel("Telefone do titular").fill(phone);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("heading", { name: "2 pedidos deste telefone" })).toBeVisible();
  await check(page, "titular-resultado");

  await page.getByRole("button", { name: "Exportar" }).click();
  await expect(page.getByText("Não foi possível exportar")).toBeVisible();
  await check(page, "titular-erro-exportar");
  broken = false;

  for (const format of Object.keys(types)) {
    await page.getByLabel("Formato").selectOption(format);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Exportar" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(`dados-do-interessado.${format}`);
    expect(await readFile(await download.path(), "utf8")).toBe(`arquivo ${format}`);
  }

  await page.getByRole("button", { name: "Apagar dados" }).click();
  await check(page, "titular-confirmar");
  await page.getByRole("alertdialog").getByRole("button", { name: "Apagar" }).click();
  await expect(page.getByText("Os dados deste titular foram apagados.")).toBeVisible();
  await check(page, "titular-apagado");

  expect(urls.filter((url) => url.includes(phone))).toEqual([]);
  expect(logs.filter((line) => line.includes(phone))).toEqual([]);
  expect(page.url()).not.toContain(phone);
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(stored).not.toContain(phone);
});
