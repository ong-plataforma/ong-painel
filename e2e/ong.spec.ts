import { expect, test } from "@playwright/test";
import { campaign, fullOng, membership, PIXEL, session } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora";
const finance = session({ ongs: [membership({ role: "finance" })] });

test("US-03: troca a marca e o topo acompanha, com texto legível", async ({ page }) => {
  // Cerca de 25 s no CI, perto dos 30 s: oito checagens de acessibilidade em sequência.
  test.slow();
  let ong = fullOng();
  let currentSession = session();
  await mockApi(page, {
    "GET /auth/me": () => ({ body: { data: currentSession } }),
    [`GET ${base}`]: () => ({ body: { data: ong } }),
    [`PATCH ${base}`]: (body) => {
      ong = { ...ong, ...(body as object) };
      currentSession = session({ ongs: [membership({ name: ong.name, color: ong.color })] });
      return { body: { data: ong } };
    },
    [`DELETE ${base}/logo`]: () => {
      ong = { ...ong, logo_url: null };
      return { body: { data: ong } };
    },
    [`POST ${base}/logo`]: () => {
      ong = { ...ong, logo_url: PIXEL };
      return { body: { data: ong } };
    },
  });

  await page.goto("/ong-aurora/marca");
  await expect(page.getByLabel("Nome da ONG")).toHaveValue("ONG Exemplo Aurora");
  await check(page, "marca");

  await page.getByLabel("WhatsApp").fill("123");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Erro: use 12 ou 13 dígitos")).toBeVisible();
  await check(page, "marca-validacao");

  await page.getByLabel("WhatsApp").fill("5500900000000");
  await page.getByLabel("Nome da ONG").fill("ONG Exemplo Horizonte");
  await page.getByLabel("Cor da ONG", { exact: true }).fill("#FACC15");
  await expect(page.getByTestId("previa").getByText("Quero adotar")).toHaveCSS(
    "color",
    "rgb(10, 10, 10)",
  );
  await expect(page.getByTestId("previa-escuro").getByText("Quero adotar")).toHaveCSS(
    "color",
    "rgb(10, 10, 10)",
  );
  // Trocar o logo envia na hora (UC007 A1), sem passar pelo Salvar.
  const upload = page.waitForRequest((request) => request.url().endsWith("/logo"));
  await page.getByLabel("Logo").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(PIXEL.split(",")[1], "base64"),
  });
  expect((await upload).headers()["content-type"]).toContain("multipart/form-data");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();

  await expect(page.getByText("Marca salva")).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("ONG Exemplo Horizonte");
  await check(page, "marca-salva");

  await page.getByRole("button", { name: "Apagar logo" }).click();
  await check(page, "marca-apagar-logo");
  await page.getByRole("alertdialog").getByRole("button", { name: "Apagar" }).click();
  await expect(page.getByText(/Nenhum logo cadastrado/)).toBeVisible();
  await expect(page.getByRole("main")).toBeFocused();

  await page.getByRole("button", { name: "Apagar WhatsApp" }).click();
  await check(page, "marca-apagar-whatsapp");
  await page.getByRole("alertdialog").getByRole("button", { name: "Apagar" }).click();
  await expect(page.getByLabel("WhatsApp", { exact: true })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Apagar WhatsApp" })).toHaveCount(0);
  await check(page, "marca-apagados");
});

test("US-10: o financeiro troca a chave Pix com confirmação e vê o histórico", async ({ page }) => {
  let ong = fullOng({ pix_key: null, pix_key_type: null });
  let changes: object[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: finance } },
    [`GET ${base}`]: () => ({ body: { data: ong } }),
    [`GET ${base}/pix/changes`]: () => ({ body: { data: changes } }),
    [`PUT ${base}/pix`]: (body) => {
      const input = body as { pix_key: string; pix_key_type: "cnpj" };
      ong = { ...ong, ...input };
      changes = [
        {
          user_name: "Dani Exemplo",
          previous_key: null,
          new_key: input.pix_key,
          created_at: "2026-12-08T13:42:00Z",
        },
      ];
      return { body: { data: ong } };
    },
  });

  await page.goto("/ong-aurora/pix");
  await expect(page.getByText("Nenhuma chave cadastrada")).toBeVisible();
  await check(page, "pix-vazio");

  await page.getByLabel("Nova chave").fill("11.222.333/0001-81");
  await page.getByRole("button", { name: "Cadastrar chave" }).click();
  await check(page, "pix-confirmar");
  // O diálogo abre num portal e ainda assim usa a cor da ONG.
  await expect(
    page.getByRole("alertdialog").getByRole("button", { name: "Confirmar troca" }),
  ).toHaveCSS("background-color", "rgb(15, 118, 110)");
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar troca" }).click();

  await expect(page.getByRole("heading", { name: "Chave atual" })).toBeVisible();
  await expect(page.getByText("Primeira chave: 11.222.333/0001-81")).toBeVisible();
  await check(page, "pix");
});

test("US-11: o financeiro cria, atualiza e encerra uma campanha", async ({ page }) => {
  let campaigns: ReturnType<typeof campaign>[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: finance } },
    [`GET ${base}/campaigns`]: () => ({ body: { data: campaigns } }),
    [`POST ${base}/campaigns`]: (body) => {
      campaigns = [campaign({ ...(body as object), raised_cents: 0 })];
      return { status: 201, body: { data: campaigns[0] } };
    },
    [`DELETE ${base}/campaigns/c1`]: () => {
      campaigns = [];
      return { status: 204 };
    },
    [`PATCH ${base}/campaigns/c1`]: (body) => {
      campaigns = [{ ...campaigns[0], ...(body as object) }];
      return { body: { data: campaigns[0] } };
    },
  });

  await page.goto("/ong-aurora/campanhas");
  await check(page, "campanhas-vazio");
  await page.getByRole("button", { name: "Nova campanha" }).click();
  await page.getByLabel("Título").fill("Ração do inverno");
  await page.getByLabel("Meta (R$)").fill("3.000,00");
  await check(page, "campanha-nova");
  await page.getByRole("button", { name: "Salvar campanha" }).click();

  await page.getByRole("button", { name: "Editar Ração do inverno" }).click();
  await page.getByLabel("Arrecadado (R$)").fill("1.250,00");
  await page.getByRole("button", { name: "Salvar campanha" }).click();
  await expect(page.getByText("42% da meta")).toBeVisible();
  await check(page, "campanhas");

  await page.getByRole("button", { name: "Encerrar Ração do inverno" }).click();
  await expect(page.getByText("Encerrada", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reativar Ração do inverno" }).click();
  await expect(page.getByText("Ativa", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Excluir Ração do inverno" }).click();
  await check(page, "campanha-excluir");
  await page.getByRole("alertdialog").getByRole("button", { name: "Excluir" }).click();
  await expect(page.getByText("Nenhuma campanha")).toBeVisible();
  await check(page, "campanha-excluida");
});
