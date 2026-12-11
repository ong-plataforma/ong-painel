import { expect, test, type Page } from "@playwright/test";
import { fullOng, membership, session } from "../tests/factories";
import { check, expectAccessible, mockApi, shot } from "./mock";

const horizonte = membership({
  slug: "ong-horizonte",
  name: "ONG Exemplo Horizonte",
  color: "#C2410C",
  role: "finance",
});
const care = membership({ slug: "ong-poente", name: "ONG Exemplo Poente", role: "care" });
const three = session({ ongs: [membership(), horizonte, care] });
const empty = { body: { data: [], next_cursor: null, total: 0 } };

const api = (page: Page) =>
  mockApi(page, {
    "GET /auth/me": { body: { data: three } },
    "GET /ongs/ong-aurora/animals": empty,
    "GET /ongs/ong-poente/animals": empty,
    "GET /ongs/ong-horizonte": { body: { data: fullOng({ ...horizonte }) } },
    "GET /ongs/ong-horizonte/pix/changes": { body: { data: [] } },
  });

const items = (page: Page) => page.getByRole("navigation", { name: "Seções" }).getByRole("link");

test("UC003: menu fixo por perfil, com usuário no rodapé e troca de ONG", async ({ page }) => {
  await api(page);
  await page.goto("/ong-aurora/animais");

  await expect(items(page)).toHaveText([
    "Animais",
    "Análise",
    "Interessados",
    "Titulares",
    "Pessoas",
    "Marca",
    "Pix",
    "Campanhas",
  ]);
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeHidden();
  await expect(page.getByText("Marina Exemplo")).toBeInViewport();
  await check(page, "menu-coordenacao");

  await page.getByRole("link", { name: "Trocar de ONG" }).click();
  await page.getByRole("link", { name: /ONG Exemplo Poente/ }).click();
  await expect(items(page)).toHaveText(["Animais", "Interessados"]);
  await shot(page, "menu-cuidado");

  await page.getByRole("link", { name: "Trocar de ONG" }).click();
  await page.getByRole("link", { name: /ONG Exemplo Horizonte/ }).click();
  await expect(items(page)).toHaveText(["Pix", "Campanhas"]);
  await shot(page, "menu-financeiro");
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [768, 390, 320]) {
    test(`gaveta a ${width} px (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 844 });
      await api(page);
      await page.goto("/ong-aurora/animais");

      await expect(items(page)).toHaveCount(0);
      await shot(page, `gaveta-fechada-${width}-${colorScheme}`);
      await page.getByRole("button", { name: "Abrir menu" }).click();

      const drawer = page.getByRole("dialog", { name: "Menu" });
      await expect(drawer.getByRole("link", { name: "Trocar de ONG" })).toBeInViewport();
      await expect(drawer.getByRole("button", { name: "Sair" })).toBeInViewport();
      await expect(page.getByRole("button", { name: "Fechar menu" })).toBeInViewport({ ratio: 1 });
      await expectAccessible(page);
      await shot(page, `gaveta-aberta-${width}-${colorScheme}`);

      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
    });
  }
}

test("a gaveta mantém a cor da ONG, fecha ao navegar e ao alargar a tela", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await api(page);
  await page.goto("/ong-horizonte/pix");
  const trigger = page.getByRole("button", { name: "Abrir menu" });
  const drawer = page.getByRole("dialog", { name: "Menu" });

  await trigger.click();
  // O portal sai da subárvore da ONG: o item ativo ainda usa o fundo derivado da cor dela.
  const soft = await drawer
    .getByRole("link", { name: "Pix" })
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(soft).not.toBe("rgb(227, 227, 228)");
  await shot(page, "gaveta-cor-da-ong-390");

  await drawer.getByRole("link", { name: "Pix" }).click();
  await expect(drawer).toBeHidden();

  await trigger.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(drawer).toBeHidden();
  await page.getByRole("link", { name: "Campanhas" }).click({ trial: true });
});

const animationOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const style = getComputedStyle(el);
    return { name: style.animationName, duration: style.animationDuration };
  });

const drawer = "[data-drawer]";
const overlay = "[data-drawer-overlay]";

for (const reduced of [false, true]) {
  test(`gaveta e fundo animam 200 ms${reduced ? " e não animam com prefers-reduced-motion" : ""}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await api(page);
    await page.goto("/ong-aurora/animais");
    await page.getByRole("button", { name: "Abrir menu" }).click();

    const entering = [await animationOf(page, drawer), await animationOf(page, overlay)];
    if (reduced) {
      expect(entering.map((a) => a.name)).toEqual(["none", "none"]);
    } else {
      expect(entering).toEqual([
        { name: "drawer-in", duration: "0.2s" },
        { name: "overlay-in", duration: "0.2s" },
      ]);
    }
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();

    await page.keyboard.press("Escape");
    if (!reduced) {
      // Sem animação o Radix desmonta na hora; com ela, a saída ainda está na tela.
      await expect(page.locator(drawer)).toHaveAttribute("data-state", "closed");
      expect([await animationOf(page, drawer), await animationOf(page, overlay)]).toEqual([
        { name: "drawer-out", duration: "0.2s" },
        { name: "overlay-out", duration: "0.2s" },
      ]);
    }
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  });
}
