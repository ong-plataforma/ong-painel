import { expect, test, type Browser, type Page } from "@playwright/test";
import { check } from "../mock";
import { inPage, lastInviteToken, loginAs } from "./api";

const A = "patas-do-vale";
const stamp = Date.now().toString().slice(-6);
const email = `convidado-${stamp}@exemplo.org`;
const campaignName = `Campanha fictícia ${stamp}`;

async function as(browser: Browser, login: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await loginAs(page, login);
  return page;
}

type Ong = {
  name: string;
  color: string;
  pix_key: string | null;
  pix_key_type: string | null;
};
const readOng = async (page: Page) =>
  ((await inPage(page, "GET", `/ongs/${A}`)).body as { data: Ong }).data;

test("equipe real: convida, aceita pelo link, muda o perfil, remove e salva a marca", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const coord = await as(browser, `coordinator@${A}.example`);
  // Convites fictícios deixados por uma rodada interrompida.
  const pending = (await inPage(coord, "GET", `/ongs/${A}/invitations`)).body as {
    data: { id: string; email: string }[];
  };
  for (const invite of pending.data.filter((item) => item.email.startsWith("convidado-"))) {
    await inPage(coord, "DELETE", `/ongs/${A}/invitations/${invite.id}`);
  }
  await coord.goto(`/${A}/pessoas`);
  await coord.getByRole("button", { name: "Convidar" }).click();
  await coord.getByLabel("E-mail").fill(email);
  await coord.getByRole("button", { name: "Enviar convite" }).click();
  await expect(coord.getByText(email, { exact: true })).toBeVisible();
  await check(coord, "real-10-pessoas");

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(`/convite#${lastInviteToken()}`);
  await expect(guest.getByLabel("E-mail do convite")).toHaveValue(email);
  await expect(guest).toHaveURL("/convite");
  await check(guest, "real-11-convite");
  await guest.getByLabel("Nome").fill(`Pessoa Convidada ${stamp}`);
  const password = `a1-${crypto.randomUUID()}`;
  await guest.getByLabel("Senha", { exact: true }).fill(password);
  await guest.getByLabel("Confirmar senha").fill(password);
  await guest.getByRole("button", { name: "Criar conta e entrar" }).click();
  await expect(guest).toHaveURL(`/${A}/animais`);

  await coord.reload();
  const name = `Pessoa Convidada ${stamp}`;
  await coord.getByLabel(`Perfil de ${name}`).selectOption("finance");
  await coord.getByRole("button", { name: `Salvar perfil de ${name}` }).click();
  await expect(coord.getByRole("button", { name: `Salvar perfil de ${name}` })).toHaveCount(0);
  await coord.getByRole("button", { name: `Remover ${name}` }).click();
  await coord.getByRole("alertdialog").getByRole("button", { name: "Remover" }).click();
  await expect(coord.getByText(email)).toHaveCount(0);

  const original = await readOng(coord);
  await coord.goto(`/${A}/marca`);
  try {
    await coord.getByLabel("Nome da ONG").fill(`${original.name} (teste)`);
    await coord.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(coord.getByText("Marca salva.")).toBeVisible();
    await expect(coord.getByRole("banner")).toContainText("(teste)");
    await check(coord, "real-12-marca");
  } finally {
    const restored = await inPage(coord, "PATCH", `/ongs/${A}`, { name: original.name });
    expect(restored.status).toBe(200);
  }
});

test("doações reais: troca a chave Pix (e devolve) e cuida de uma campanha", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const finance = await as(browser, `finance@${A}.example`);
  const original = await readOng(finance);
  // Sem chave de origem não há como desfazer: a base de demonstração é compartilhada.
  expect(original.pix_key).not.toBeNull();

  await finance.goto(`/${A}/pix`);
  const key = crypto.randomUUID();
  try {
    await finance.getByLabel("Tipo de chave").selectOption("random");
    await finance.getByLabel("Nova chave").fill(key);
    await finance.getByRole("button", { name: "Trocar chave" }).click();
    await finance.getByRole("alertdialog").getByRole("button", { name: "Trocar chave" }).click();
    await expect(finance.getByRole("alertdialog")).toHaveCount(0);
    await expect(finance.getByText(key, { exact: true }).first()).toBeVisible();
    await check(finance, "real-13-pix");

    // CNPJ com dígitos errados: a recusa vem da API.
    await finance.getByLabel("Tipo de chave").selectOption("cnpj");
    await finance.getByLabel("Nova chave").fill("11.111.111/1111-11");
    await finance.getByRole("button", { name: "Trocar chave" }).click();
    await finance.getByRole("alertdialog").getByRole("button", { name: "Trocar chave" }).click();
    await expect(finance.getByText("Informe um CNPJ válido")).toBeVisible();
    await check(finance, "real-14-pix-recusado");
  } finally {
    const restored = await inPage(finance, "PUT", `/ongs/${A}/pix`, {
      pix_key_type: original.pix_key_type,
      pix_key: original.pix_key,
    });
    expect(restored.status).toBe(200);
  }

  await finance.goto(`/${A}/campanhas`);
  await finance.getByRole("button", { name: "Nova campanha" }).click();
  await finance.getByLabel("Título").fill(campaignName);
  await finance.getByLabel("Meta (R$)").fill("1.000,00");
  await finance.getByRole("button", { name: "Salvar campanha" }).click();
  const card = finance.getByRole("listitem").filter({ hasText: campaignName });
  await card.getByRole("button", { name: `Editar ${campaignName}` }).click();
  await finance.getByLabel("Arrecadado (R$)").fill("250,50");
  await finance.getByRole("button", { name: "Salvar campanha" }).click();
  await expect(card).toContainText("25% da meta");
  await check(finance, "real-15-campanhas");
  await card.getByRole("button", { name: `Encerrar ${campaignName}` }).click();
  await expect(card).toContainText("Encerrada");
});
