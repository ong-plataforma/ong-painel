import { expect, test } from "@playwright/test";
import { sessao, vinculo } from "../tests/factories";
import { expectAccessible, mockApi, shot } from "./mock";

const duas = sessao({
  ongs: [
    vinculo(),
    vinculo({
      slug: "ong-horizonte",
      nome: "ONG Exemplo Horizonte",
      cor: "#FACC15",
      perfil: "financeiro",
    }),
  ],
});

const semAnimais = {
  "GET /ongs/ong-aurora/animals": { body: { data: [], next_cursor: null } },
};

async function login(page: import("@playwright/test").Page) {
  await page.getByLabel("E-mail").fill("marina@exemplo.org");
  await page.getByLabel("Senha").fill("senha-ficticia");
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
  await expectAccessible(page);
  await shot(page, "entrar-1280");
});

test("US-01: entra, escolhe a ONG e não vê ONG sem vínculo", async ({ page }) => {
  await mockApi(page, {
    ...semAnimais,
    "POST /auth/login": { body: { data: duas } },
    "GET /auth/me": { body: { data: duas } },
  });
  await page.goto("/entrar");
  await login(page);

  await expect(page.getByRole("heading", { name: "Qual ONG você vai acessar?" })).toBeVisible();
  await expectAccessible(page);
  await shot(page, "escolher-ong-1280");

  await page.getByRole("link", { name: "Acessar ONG Exemplo Aurora" }).click();
  await expect(page).toHaveURL("/ong-aurora/animais");
  await expect(page.getByRole("banner")).toContainText("ONG Exemplo Aurora");
  await expectAccessible(page);
  await shot(page, "casca-1280");

  await page.goto("/ong-de-outra-pessoa/animais");
  await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  await shot(page, "outra-ong-1280");

  // O financeiro não abre a fila nem pela URL.
  await page.goto("/ong-horizonte/interessados");
  await expect(
    page.getByRole("heading", { name: "Seu perfil não permite esta área" }),
  ).toBeVisible();
  await shot(page, "sem-permissao-1280");
});

test("com uma ONG entra direto; no celular o menu recolhe", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, {
    ...semAnimais,
    "POST /auth/login": { body: { data: sessao() } },
    "GET /auth/me": { body: { data: sessao() } },
    "POST /auth/logout": { status: 204 },
  });
  await page.goto("/entrar");
  await shot(page, "entrar-390");
  await login(page);

  await expect(page).toHaveURL("/ong-aurora/animais");
  await page.getByText("Menu", { exact: true }).click();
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
