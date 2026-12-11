import { expect, test, type Locator, type Page } from "@playwright/test";
import { campaign, member, session } from "../tests/factories";
import { mockApi, shot } from "./mock";

const base = "/ongs/ong-aurora";
const rafa = member({
  id: "m2",
  name: "Rafa Exemplo",
  email: "rafa@exemplo.org",
  role: "care",
});

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Anda com Tab até o alvo, como quem não usa mouse, e exige foco visível. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) {
      await expect(target).toHaveCSS("outline-style", "solid");
      return;
    }
  }
  throw new Error("O Tab não alcançou o elemento.");
}

test("teclado: pular o menu, usar o diálogo e não perder o foco", async ({ page }) => {
  let members = [member(), rafa];
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}/members`]: () => ({ body: { data: members } }),
    [`GET ${base}/invitations`]: { body: { data: [] } },
    [`PATCH ${base}/members/m2`]: () => {
      members = [member(), { ...rafa, role: "finance" }];
      return { status: 204 };
    },
    [`DELETE ${base}/members/m2`]: () => {
      members = [member()];
      return { status: 204 };
    },
  });
  await page.goto("/ong-aurora/pessoas");
  await expect(page.getByText("rafa@exemplo.org")).toBeVisible();
  const main = page.getByRole("main");

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Ir para o conteúdo" });
  await expect(skip).toBeFocused();
  await shot(page, "a11y-pular-para-o-conteudo");
  await page.keyboard.press("Enter");
  await expect(main).toBeFocused();

  const select = page.getByLabel("Perfil de Rafa Exemplo");
  await tabTo(page, select);
  await select.selectOption("finance");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(select).toBeFocused();

  const remove = page.getByRole("button", { name: "Remover Rafa Exemplo" });
  await tabTo(page, remove);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  for (let step = 0; step < 4; step += 1) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await shot(page, "a11y-foco-no-dialogo");
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();

  // Depois de remover, o botão não existe mais: o foco fica no conteúdo.
  await page.keyboard.press("Enter");
  await tabTo(page, dialog.getByRole("button", { name: "Remover" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText("rafa@exemplo.org")).toHaveCount(0);
  await expect(main).toBeFocused();
});

test("teclado: o botão mantém o foco enquanto salva; texto ampliado sem rolagem", async ({
  page,
}) => {
  let current = campaign();
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}/campaigns`]: () => ({ body: { data: [current] } }),
    [`PATCH ${base}/campaigns/c1`]: (body) => {
      current = { ...current, ...(body as object) };
      return { body: { data: current } };
    },
  });
  await page.goto("/ong-aurora/campanhas");

  const toggle = page.getByRole("button", { name: /Encerrar Ração/ });
  await expect(toggle).toBeVisible();
  await tabTo(page, toggle);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Campanha encerrada.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Reativar Ração/ })).toBeFocused();
  await shot(page, "a11y-aviso-no-topo");

  // WCAG 1.4.12: espaçamento de texto aumentado pelo usuário.
  const spacing = await page.addStyleTag({
    content:
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }",
  });
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await shot(page, "a11y-espacamento-320");
  await spacing.evaluate((style) => (style as HTMLStyleElement).remove());
  await page.setViewportSize({ width: 1280, height: 720 });

  // WCAG 1.4.4: o leiaute usa rem, então dobrar a fonte da raiz amplia tudo.
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await shot(page, "a11y-texto-200");
});
