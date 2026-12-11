import { expect, test } from "@playwright/test";
import { membership, session } from "../tests/factories";
import { check, expectAccessible, mockApi, shot } from "./mock";

const two = session({
  ongs: [
    membership(),
    membership({
      slug: "ong-horizonte",
      name: "ONG Exemplo Horizonte",
      color: "#FACC15",
      role: "finance",
    }),
  ],
});

const noAnimals = {
  "GET /ongs/ong-aurora/animals": { body: { data: [], next_cursor: null, total: 0 } },
};

async function login(page: import("@playwright/test").Page) {
  await page.getByLabel("E-mail").fill("marina@exemplo.org");
  await page.getByLabel("Senha", { exact: true }).fill("senha-ficticia");
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("smoke: /entrar abre sem erro no console e com os cabeçalhos", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/entrar");

  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(page).toHaveTitle("Entrar · Plataforma de Adoção");
  expect(response?.headers()).toMatchObject({
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
  });
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(errors).toEqual([]);
  await check(page, "entrar");
});

test("US-01: entra, escolhe a ONG e não vê ONG sem vínculo", async ({ page }) => {
  await mockApi(page, {
    ...noAnimals,
    "POST /auth/login": { body: { data: two } },
    "GET /auth/me": { body: { data: two } },
  });
  await page.goto("/entrar");
  await login(page);

  await expect(page.getByRole("heading", { name: "Qual ONG você vai acessar?" })).toBeVisible();
  await check(page, "escolher-ong");

  await page.getByRole("link", { name: "Acessar ONG Exemplo Aurora" }).click();
  await expect(page).toHaveURL("/ong-aurora/animais");
  await expect(page.getByRole("banner")).toContainText("ONG Exemplo Aurora");
  await expectAccessible(page);
  await shot(page, "casca-1280");

  await page.goto("/ong-de-outra-pessoa/animais");
  await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  await check(page, "outra-ong");

  // O financeiro não abre a fila nem pela URL.
  await page.goto("/ong-horizonte/interessados");
  await expect(
    page.getByRole("heading", { name: "Seu perfil não permite esta área" }),
  ).toBeVisible();
  await check(page, "sem-permissao");
});

test("com uma ONG entra direto; no celular o menu recolhe", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, {
    ...noAnimals,
    "POST /auth/login": { body: { data: session() } },
    "GET /auth/me": { body: { data: session() } },
    "POST /auth/logout": { status: 204 },
  });
  await page.goto("/entrar");
  await shot(page, "entrar-390");
  await login(page);

  await expect(page).toHaveURL("/ong-aurora/animais");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("link", { name: "Campanhas" })).toBeVisible();
  await expectAccessible(page);
  await shot(page, "menu-390");

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
});

test("sessão vencida leva ao login e volta depois", async ({ page }) => {
  await mockApi(page, { "GET /auth/me": { status: 401, body: { title: "Entre", status: 401 } } });

  await page.goto("/ong-aurora/pix");

  await expect(page).toHaveURL("/entrar?voltar=%2Fong-aurora%2Fpix");
});
