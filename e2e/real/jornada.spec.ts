import { expect, test, type Browser, type Page } from "@playwright/test";
import { check } from "../mock";
import { API, ensureMember, inPage, loginAs } from "./api";

const A = "patas-do-vale";
const B = "lar-dos-bigodes";

// Nomes e telefone únicos por execução. Tudo fictício.
const stamp = Date.now().toString().slice(-6);
const animalName = `Teste ${stamp}`;
const applicant = `Pessoa Fictícia ${stamp}`;
const phone = `41900${stamp}`;

/** Uma janela por pessoa, como na vida real. */
async function as(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await loginAs(page, email);
  return page;
}

test("jornada real: cadastra, publica, recebe interesse, troca de ONG e isola", async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000);

  const coordB = await as(browser, `coordinator@${B}.example`);
  await ensureMember(coordB, B, `coordinator@${A}.example`);

  // Cuidado cadastra com foto e envia para análise.
  const care = await as(browser, `care@${A}.example`);
  await expect(care).toHaveURL(`/${A}/animais`);
  await check(care, "real-01-animais");
  await care.getByRole("link", { name: "Novo animal" }).first().click();
  await care.getByLabel("Nome (obrigatório)").fill(animalName);
  await care.getByLabel("Espécie (obrigatório)").selectOption("dog");
  await care.getByLabel("Sexo").selectOption("female");
  await care.getByLabel("Porte").selectOption("medium");
  await care.getByLabel("História").fill("Cadastro fictício do roteiro de teste.");
  await care.getByRole("button", { name: "Salvar" }).click();
  await care.waitForURL((url) => /\/animais\/(?!novo)[^/]+$/.test(url.pathname));
  const animalId = new URL(care.url()).pathname.split("/").pop()!;

  // Um PNG de verdade, sem arquivo no repositório.
  const photo = await care.screenshot({ clip: { x: 0, y: 0, width: 400, height: 300 } });
  await care
    .getByLabel("Escolher fotos")
    .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: photo });
  await expect(care.getByText("1 de 10 fotos", { exact: false })).toBeVisible();
  const image = care.getByRole("img", { name: `Foto 1 de ${animalName}` });
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await check(care, "real-02-rascunho");
  await care.getByRole("button", { name: "Enviar para análise" }).click();
  await expect(care.getByText("Em análise", { exact: true })).toBeVisible();
  await check(care, "real-03-em-analise");

  // Coordenação, agora em duas ONGs, escolhe uma e publica.
  const coord = await as(browser, `coordinator@${A}.example`);
  await expect(coord.getByRole("heading", { name: "Qual ONG você vai acessar?" })).toBeVisible();
  await check(coord, "real-04-escolher-ong");
  await coord.getByRole("link", { name: "Acessar Patas do Vale" }).click();
  await coord.getByRole("link", { name: "Análise", exact: true }).click();
  await coord.getByRole("link", { name: new RegExp(animalName) }).click();
  await expect(coord.getByRole("heading", { name: animalName })).toBeVisible();
  await check(coord, "real-05-analise");
  await coord.getByLabel("Conferi os dados e as fotos").check();
  await coord.getByRole("button", { name: "Publicar" }).click();
  await expect(coord.getByText("Animal publicado.")).toBeVisible();
  await check(coord, "real-06-publicado");

  // O interesse chega pelo catálogo (aqui, pelo mesmo endpoint público).
  const publicResponse = await request.get(`${API}/api/v1/public/${A}`);
  const { data } = await publicResponse.json();
  const interest = await request.post(`${API}/api/v1/public/${A}/animals/${animalId}/interest`, {
    data: {
      name: applicant,
      phone,
      is_adult: true,
      privacy_notice_version: data.privacy_notice_version,
    },
  });
  expect(interest.status()).toBe(201);

  await coord.getByRole("link", { name: "Interessados", exact: true }).click();
  const card = coord.getByRole("heading", { name: applicant });
  const more = coord.getByRole("button", { name: "Carregar mais" });
  // A fila vem do mais antigo para o mais novo: o pedido novo está no fim.
  await expect(coord.getByRole("group", { name: "Situação" })).toBeVisible();
  await expect(coord.getByRole("button", { name: /^Salvar/ }).first()).toBeVisible();
  while (!(await card.isVisible()) && (await more.isVisible())) await more.click();
  await expect(card).toBeVisible();
  await check(coord, "real-07-fila");

  // Troca de ONG: nada da primeira aparece na segunda.
  await coord.getByRole("link", { name: "Trocar de ONG" }).click();
  await coord.getByRole("link", { name: "Acessar Lar dos Bigodes" }).click();
  await expect(coord.getByRole("banner")).toContainText("Lar dos Bigodes");
  await expect(coord.getByRole("link", { name: /^Abrir/ }).first()).toBeVisible();
  await expect(coord.getByText(animalName)).toHaveCount(0);
  await check(coord, "real-08-outra-ong-animais");
  await coord.getByRole("link", { name: "Interessados", exact: true }).click();
  await expect(coord.getByRole("group", { name: "Situação" })).toBeVisible();
  await expect(coord.getByRole("status")).toHaveCount(0);
  await expect(coord.getByText(applicant)).toHaveCount(0);
  await check(coord, "real-09-outra-ong-fila");
  await coord.getByRole("link", { name: "Dados de um interessado" }).click();
  await coord.getByLabel("Telefone com DDD").fill(phone);
  await coord.getByRole("button", { name: "Buscar" }).click();
  await expect(coord.getByText("Nenhum pedido com esse telefone nesta ONG.")).toBeVisible();
  await coord.goto(`/${B}/animais/${animalId}`);
  await expect(coord.getByText("Animal não encontrado.")).toBeVisible();
  await check(coord, "real-10-outra-ong-detalhe");

  // Quem é só da segunda ONG não alcança a primeira, nem pela API.
  const careB = await as(browser, `care@${B}.example`);
  await careB.goto(`/${A}/animais/${animalId}`);
  await expect(careB.getByRole("heading", { name: "Não encontrado" })).toBeVisible();
  await check(careB, "real-11-sem-vinculo");
  for (const route of [`animals/${animalId}`, "animals", "adoption-requests"]) {
    expect((await inPage(careB, "GET", `/ongs/${A}/${route}`)).status).toBe(404);
  }

  // Limpeza: apaga o pedido fictício e tira o animal do catálogo.
  await coord.goto(`/${A}/interessados/titular`);
  await coord.getByLabel("Telefone com DDD").fill(phone);
  await coord.getByRole("button", { name: "Buscar" }).click();
  await expect(coord.getByRole("heading", { name: "1 pedido encontrado" })).toBeVisible();
  await check(coord, "real-12-titular");
  const [download] = await Promise.all([
    coord.waitForEvent("download"),
    coord.getByRole("button", { name: "Exportar dados (JSON)" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^interessado-/);
  await coord.getByRole("button", { name: /^Apagar ?pedido sobre/ }).click();
  await coord.getByRole("button", { name: "Apagar pedido", exact: true }).click();
  await expect(coord.getByText("Os dados deste interessado foram apagados.")).toBeVisible();

  await coord.goto(`/${A}/animais/${animalId}`);
  await coord.getByLabel("Status").selectOption("adopted");
  await coord.getByRole("button", { name: "Salvar" }).click();
  await expect(coord.getByText("Dados salvos.")).toBeVisible();
});
