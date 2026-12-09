import { expect, test } from "@playwright/test";
import { membro, sessao } from "../tests/factories";
import { check, mockApi } from "./mock";

const base = "/ongs/ong-aurora";
const rafa = membro({
  id: "m2",
  nome: "Rafa Exemplo",
  email: "rafa@exemplo.org",
  perfil: "cuidado",
});

test("US-02: convida, cancela, muda perfil e remove", async ({ page }) => {
  let members = [membro(), rafa];
  let invites: object[] = [];
  await mockApi(page, {
    "GET /auth/me": { body: { data: sessao() } },
    [`GET ${base}/members`]: () => ({ body: { data: members } }),
    [`GET ${base}/invitations`]: () => ({ body: { data: invites } }),
    [`POST ${base}/invitations`]: () => {
      const invite = {
        id: "i1",
        email: "lia@exemplo.org",
        perfil: "cuidado",
        expira_em: "2026-12-15T12:00:00Z",
      };
      invites = [invite];
      return { status: 201, body: { data: invite } };
    },
    [`DELETE ${base}/invitations/i1`]: () => {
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
      members = [membro()];
      return { status: 204 };
    },
  });

  await page.goto("/ong-aurora/pessoas");
  await expect(page.getByText("Nenhum convite esperando resposta.")).toBeVisible();
  await check(page, "pessoas");

  await page.getByLabel("E-mail").fill("lia@exemplo.org");
  await page.getByRole("button", { name: "Enviar convite" }).click();
  await expect(page.getByText("Cuidado e saúde · vence em 15/12/2026")).toBeVisible();
  await check(page, "pessoas-convite-pendente");
  await page.getByRole("button", { name: "Cancelar convite de lia@exemplo.org" }).click();
  await expect(page.getByText("Nenhum convite esperando resposta.")).toBeVisible();

  await page.getByLabel("Perfil de Marina Exemplo").selectOption("financeiro");
  await page.getByRole("button", { name: "Salvar perfil de Marina Exemplo" }).click();
  await expect(page.getByText("Dê o perfil de coordenação a outra pessoa")).toBeVisible();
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
          ong_nome: "ONG Exemplo Aurora",
          email: "rafa@exemplo.org",
          perfil: "cuidado",
          precisa_senha: true,
        },
      },
    },
  });

  await page.goto("/convite#token-ficticio-123");
  await expect(
    page.getByRole("heading", { name: "Convite para ONG Exemplo Aurora" }),
  ).toBeVisible();
  await expect(page).toHaveURL("/convite");
  await check(page, "convite");

  await page.getByRole("button", { name: "Criar conta e entrar" }).click();
  await expect(page.getByText("A senha precisa de pelo menos 10 caracteres.")).toBeVisible();
  await check(page, "convite-validacao");

  // O fragmento nunca é enviado; só o pedido inicial do documento o carrega no navegador.
  expect(urls.slice(1).filter((url) => url.includes("token-ficticio"))).toEqual([]);
  expect(logs.filter((line) => line.includes("token-ficticio"))).toEqual([]);

  await page.goto("/convite");
  await expect(page.getByText("Este convite não vale mais.")).toBeVisible();
  await check(page, "convite-invalido");
});
