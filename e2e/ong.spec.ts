import { expect, test } from "@playwright/test";
import { campanha, ongCompleta, PIXEL, sessao, vinculo } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora";
const financeiro = sessao({ ongs: [vinculo({ perfil: "financeiro" })] });

test("US-03: troca a marca e o topo acompanha, com texto legível", async ({ page }) => {
  let ong = ongCompleta();
  let session = sessao();
  await mockApi(page, {
    "GET /auth/me": () => ({ body: { data: session } }),
    [`GET ${base}`]: () => ({ body: { data: ong } }),
    [`PATCH ${base}`]: (body) => {
      ong = { ...ong, ...(body as object) };
      session = sessao({ ongs: [vinculo({ nome: ong.nome, cor: ong.cor })] });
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
  await page.getByRole("button", { name: "Salvar marca" }).click();
  await expect(page.getByText("Use de 12 a 13 números, com 55 e DDD.")).toBeVisible();
  await check(page, "marca-validacao");

  await page.getByLabel("WhatsApp").fill("5500900000000");
  await page.getByLabel("Nome da ONG").fill("ONG Exemplo Horizonte");
  await page.getByLabel("Cor da ONG", { exact: true }).fill("#FACC15");
  await expect(page.getByTestId("previa")).toHaveCSS("color", "rgb(0, 0, 0)");
  await page.getByLabel("Logo").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(PIXEL.split(",")[1], "base64"),
  });
  const upload = page.waitForRequest((request) => request.url().endsWith("/logo"));
  await page.getByRole("button", { name: "Salvar marca" }).click();
  expect((await upload).headers()["content-type"]).toContain("multipart/form-data");

  await expect(page.getByText("Marca salva. O catálogo já usa os novos dados.")).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("ONG Exemplo Horizonte");
  await check(page, "marca-salva");
});

test("US-10: o financeiro troca a chave Pix com confirmação e vê o histórico", async ({ page }) => {
  let ong = ongCompleta({ chave_pix: null, tipo_chave_pix: null });
  let changes: object[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: financeiro } },
    [`GET ${base}`]: () => ({ body: { data: ong } }),
    [`GET ${base}/pix/changes`]: () => ({ body: { data: changes } }),
    [`PUT ${base}/pix`]: (body) => {
      const input = body as { chave_pix: string; tipo_chave_pix: "cnpj" };
      ong = { ...ong, ...input };
      changes = [
        {
          usuario_nome: "Dani Exemplo",
          chave_anterior: null,
          chave_nova: input.chave_pix,
          criado_em: "2026-12-08T13:42:00Z",
        },
      ];
      return { body: { data: ong } };
    },
  });

  await page.goto("/ong-aurora/pix");
  await expect(page.getByRole("heading", { name: "Nenhuma chave cadastrada" })).toBeVisible();
  await check(page, "pix-vazio");

  await page.getByLabel("Chave Pix").fill("11.222.333/0001-81");
  await page.getByRole("button", { name: "Salvar chave" }).click();
  await check(page, "pix-confirmar");
  await page.getByRole("alertdialog").getByRole("button", { name: "Trocar chave" }).click();

  await expect(page.getByRole("heading", { name: "Chave atual" })).toBeVisible();
  await expect(page.getByText("De sem chave para 11.222.333/0001-81")).toBeVisible();
  await check(page, "pix");
});

test("US-11: o financeiro cria, atualiza e encerra uma campanha", async ({ page }) => {
  let campaigns: ReturnType<typeof campanha>[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: financeiro } },
    [`GET ${base}/campaigns`]: () => ({ body: { data: campaigns } }),
    [`POST ${base}/campaigns`]: (body) => {
      campaigns = [campanha({ ...(body as object), arrecadado_centavos: 0 })];
      return { status: 201, body: { data: campaigns[0] } };
    },
    [`PATCH ${base}/campaigns/c1`]: (body) => {
      campaigns = [{ ...campaigns[0], ...(body as object) }];
      return { body: { data: campaigns[0] } };
    },
  });

  await page.goto("/ong-aurora/campanhas");
  await check(page, "campanhas-vazio");
  await page.getByRole("button", { name: "Criar campanha" }).click();
  await page.getByLabel("Título").fill("Ração do inverno");
  await page.getByLabel("Meta (R$)").fill("3.000,00");
  await check(page, "campanha-nova");
  await page.getByRole("button", { name: "Criar campanha" }).click();

  await page.getByLabel("Arrecadado até agora (R$)").fill("1.250,00");
  await page.getByRole("button", { name: "Atualizar valor de Ração do inverno" }).click();
  await expect(page.getByText("(42%)")).toBeVisible();
  await check(page, "campanhas");

  await page.getByRole("button", { name: "Encerrar Ração do inverno" }).click();
  await expect(page.getByText("Encerrada", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reativar Ração do inverno" }).click();
  await expect(page.getByText("Ativa", { exact: true })).toBeVisible();
});
