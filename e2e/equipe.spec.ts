import { expect, test } from "@playwright/test";
import { member, session } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora";
const rafa = member({
  id: "m2",
  name: "Rafa Exemplo",
  email: "rafa@exemplo.org",
  role: "care",
});

test("US-02: convida, cancela, muda perfil e remove", async ({ page }) => {
  let members = [member(), rafa];
  let invites: object[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}/members`]: () => ({ body: { data: members } }),
    [`GET ${base}/invitations`]: () => ({ body: { data: invites } }),
    [`POST ${base}/invitations`]: () => {
      const invite = {
        id: "i1",
        email: "lia@exemplo.org",
        role: "care",
        expires_at: "2026-12-15T12:00:00Z",
      };
      invites = [invite];
      return { status: 201, body: { data: invite } };
    },
    [`POST ${base}/invitations/i1/resend`]: () => {
      invites = [{ ...invites[0], id: "i2" }];
      return { status: 201, body: { data: invites[0] } };
    },
    [`DELETE ${base}/invitations/i2`]: () => {
      invites = [];
      return { status: 204 };
    },
    [`PATCH ${base}/members/m1`]: {
      status: 409,
      body: {
        title: "Conflito",
        status: 409,
        detail: "A ONG precisa de pelo menos uma pessoa na coordenação.",
      },
    },
    [`DELETE ${base}/members/m2`]: () => {
      members = [member()];
      return { status: 204 };
    },
  });

  await page.goto("/ong-aurora/pessoas");
  await expect(page.getByText("Nenhum convite pendente")).toBeVisible();
  await check(page, "pessoas");

  await page.getByRole("button", { name: "Convidar" }).click();
  await page.getByLabel("E-mail").fill("lia@exemplo.org");
  await page.getByRole("button", { name: "Enviar convite" }).click();
  await expect(page.getByText(/Cuidado e saúde · enviado /)).toBeVisible();
  await check(page, "pessoas-convite-pendente");
  await page.getByRole("button", { name: "Reenviar convite de lia@exemplo.org" }).click();
  await expect(page.getByText("O link anterior deixou de valer.")).toBeVisible();
  await check(page, "pessoas-convite-reenviado");
  await page.getByRole("button", { name: "Cancelar convite de lia@exemplo.org" }).click();
  await check(page, "pessoas-cancelar-convite");
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar convite" }).click();
  await expect(page.getByText("Nenhum convite pendente")).toBeVisible();

  await page.getByLabel("Perfil de Marina Exemplo").selectOption("finance");
  await page.getByRole("button", { name: "Salvar perfil de Marina Exemplo" }).click();
  await expect(page.getByText("Dê o perfil Coordenação a outra pessoa")).toBeVisible();
  await check(page, "pessoas-ultima-coordenacao");

  await page.getByRole("button", { name: "Remover Rafa Exemplo" }).click();
  await check(page, "pessoas-remover");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
  await expect(page.getByText("rafa@exemplo.org")).toHaveCount(0);
});

test("US-02: o convite abre pelo fragmento, que sai da barra e não vai a lugar nenhum", async ({
  page,
}) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));
  await mockApi(page, {
    "POST /auth/invitations/show": {
      body: {
        data: {
          ong_name: "ONG Exemplo Aurora",
          color: "#0F766E",
          logo_url: null,
          email: "rafa@exemplo.org",
          role: "care",
          needs_password: true,
        },
      },
    },
  });

  await page.goto("/convite#token-ficticio-123");
  await expect(page.getByRole("heading", { name: "Aceitar convite" })).toBeVisible();
  await expect(page.getByText("ONG Exemplo Aurora")).toBeVisible();
  await expect(page.getByLabel("E-mail do convite")).toHaveValue("rafa@exemplo.org");
  await expect(page).toHaveURL("/convite");
  await check(page, "convite");

  await page.getByRole("button", { name: "Criar conta e entrar" }).click();
  await expect(page.getByText("Erro: a senha não cumpre os requisitos")).toBeVisible();
  await check(page, "convite-validacao");

  const password = page.getByLabel("Senha", { exact: true });
  await password.fill("senha-ficticia-1");
  await page.getByLabel("Confirmar senha").fill("senha-ficticia-1");
  await page.getByRole("button", { name: "Mostrar senha" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await check(page, "convite-criterios");

  // O fragmento nunca é enviado; só o pedido inicial do documento o carrega no navegador.
  expect(urls.slice(1).filter((url) => url.includes("token-ficticio"))).toEqual([]);
  expect(logs.filter((line) => line.includes("token-ficticio"))).toEqual([]);

  await page.goto("/convite");
  await expect(page.getByText("Convite inválido ou expirado")).toBeVisible();
  await check(page, "convite-invalido");
});

test("UC004: conta existente aceita o convite com a senha atual", async ({ page }) => {
  let accepted: unknown = null;
  await mockApi(page, {
    "POST /auth/invitations/show": {
      body: {
        data: {
          ong_name: "ONG Exemplo Aurora",
          color: "#0F766E",
          logo_url: null,
          email: "rafa@exemplo.org",
          role: "care",
          needs_password: false,
        },
      },
    },
    "POST /auth/invitations/accept": (body) => {
      accepted = body;
      return { status: 204 };
    },
    // Recusa o login: aqui interessa só o que foi enviado no aceite e no login.
    "POST /auth/login": {
      status: 422,
      body: { status: 422, title: "E-mail ou senha incorretos." },
    },
  });

  await page.goto("/convite#token-ficticio-456");
  await expect(page.getByText("ONG Exemplo Aurora")).toBeVisible();
  await check(page, "convite-conta-existente");

  await page.getByLabel("Senha", { exact: true }).fill("senha-atual-1");
  await page.getByRole("button", { name: "Entrar e aceitar" }).click();
  await expect
    .poll(() => accepted)
    .toEqual({
      token: "token-ficticio-456",
      password: "senha-atual-1",
    });
});
