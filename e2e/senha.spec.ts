import { expect, test } from "@playwright/test";
import { session } from "../tests/factories";
import { check, mockApi, shot } from "./mock";

test("US-12: pede o link pela entrada e vê a mesma confirmação", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  await mockApi(page, { "POST /auth/password/forgot": { status: 204 } });

  await page.goto("/entrar");
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await expect(page.getByRole("heading", { name: "Recuperar senha" })).toBeVisible();
  await check(page, "recuperar-senha");

  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByText("Erro: informe um e-mail válido.")).toBeVisible();
  await check(page, "recuperar-senha-erro");

  await page.getByLabel("E-mail").fill("marina@exemplo.org");
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByText("Se houver uma conta com esse e-mail")).toBeVisible();
  await check(page, "recuperar-senha-enviado");

  expect(urls.filter((url) => url.includes("marina"))).toEqual([]);
});

test("US-12: troca a senha pelo link, sem o token sair do fragmento", async ({ page }) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));
  let body: unknown;
  await mockApi(page, {
    "POST /auth/password/reset": (sent) => {
      body = sent;
      return { status: 204 };
    },
  });

  await page.goto("/nova-senha#token-ficticio-456");
  await expect(page.getByRole("heading", { name: "Nova senha" })).toBeVisible();
  await expect(page).toHaveURL("/nova-senha");
  await check(page, "nova-senha");

  const password = page.getByLabel("Nova senha", { exact: true });
  await password.fill("curta");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByText("Erro: a senha não cumpre os requisitos")).toBeVisible();
  await check(page, "nova-senha-erro");

  await password.fill("senha-nova-1");
  await expect(page.getByText("Erro: a senha não cumpre os requisitos")).toBeHidden();
  await page.getByLabel("Repita a nova senha").fill("senha-nova-1");
  await shot(page, "nova-senha-preenchida");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByRole("heading", { name: "Senha trocada" })).toBeVisible();
  await check(page, "nova-senha-trocada");

  expect(body).toEqual({ token: "token-ficticio-456", password: "senha-nova-1" });
  // O fragmento nunca é enviado; só o pedido inicial do documento o carrega no navegador.
  expect(urls.slice(1).filter((url) => url.includes("token-ficticio"))).toEqual([]);
  expect(logs.filter((line) => line.includes("token-ficticio"))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(stored).not.toContain("token-ficticio");

  await page.goto("/nova-senha");
  await expect(page.getByText("Link vencido ou já usado")).toBeVisible();
  await check(page, "nova-senha-vencido");
});

test("US-19: avisa antes de expirar; Continuar mantém a tela e o texto", async ({ page }) => {
  await page.clock.install();
  await mockApi(page, {
    "GET /auth/me": { body: { data: session({ expires_in_seconds: 600 }) } },
    "GET /ongs/ong-aurora/animals": { body: { data: [], next_cursor: null, total: 0 } },
    "POST /auth/logout": { status: 204 },
  });
  await page.goto("/ong-aurora/animais/novo");
  const name = page.getByLabel("Nome (obrigatório)");
  await name.fill("Biscoito");
  const dialog = page.getByRole("alertdialog", { name: "Sua sessão vai expirar" });
  await expect(dialog).toBeHidden();

  await page.clock.fastForward("05:00");
  await expect(dialog).toContainText("Faltam 5 minutos.");
  await shot(page, "sessao-aberta");

  // Esc faz o mesmo que Continuar e devolve o foco à tela.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("Biscoito");
  await shot(page, "sessao-continuada");

  await page.clock.fastForward("05:00");
  await check(page, "sessao-expirando");
  await dialog.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
});

test("US-19: passado o prazo, os dados saem da tela", async ({ page }) => {
  await page.clock.install();
  await mockApi(page, {
    "GET /auth/me": { body: { data: session({ expires_in_seconds: 600 }) } },
    "GET /ongs/ong-aurora/animals": { body: { data: [], next_cursor: null, total: 0 } },
  });
  await page.goto("/ong-aurora/animais/novo");
  await expect(page.getByLabel("Nome (obrigatório)")).toBeVisible();

  await page.clock.fastForward("11:00");

  await expect(page).toHaveURL(/\/entrar\?.*expirou=1/);
  await shot(page, "sessao-expirada");
});

test("US-19: Sair numa aba leva a outra à entrada", async ({ context, page }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await mockApi(tab, {
      "GET /auth/me": { body: { data: session() } },
      "GET /ongs/ong-aurora/animals": { body: { data: [], next_cursor: null, total: 0 } },
      "POST /auth/logout": { status: 204 },
    });
    await tab.goto("/ong-aurora/animais/novo");
    await expect(tab.getByLabel("Nome (obrigatório)")).toBeVisible();
  }

  await page.getByRole("button", { name: "Sair" }).click();

  await expect(other).toHaveURL(/\/entrar/);
  await shot(other, "sessao-saida-outra-aba");
});
