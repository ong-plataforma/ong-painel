import type { Page, Route } from "@playwright/test";
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const API = "http://localhost:8000";

type Reply = {
  status?: number;
  body?: unknown;
  /** Download no lugar de JSON, com o nome que a API põe no `Content-Disposition`. */
  file?: { contentType: string; name: string; content: string };
};
export type Handlers = Record<string, Reply | ((body: unknown) => Reply)>;

const cors = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-credentials": "true",
  // Como na API: sem isto o navegador esconde o nome do arquivo.
  "access-control-expose-headers": "Content-Disposition",
};

/**
 * API simulada. As chaves são "MÉTODO /caminho" (sem `/api/v1`); rota não
 * prevista falha o teste, para nada passar sem querer.
 */
export async function mockApi(page: Page, handlers: Handlers): Promise<void> {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const { pathname, search } = new URL(request.url());

    if (pathname === "/sanctum/csrf-cookie") {
      return route.fulfill({ status: 204, headers: cors });
    }

    // Chave com a query tem prioridade sobre a só com o caminho.
    const key = `${request.method()} ${pathname.replace("/api/v1", "")}`;
    const handler = handlers[`${key}${search}`] ?? handlers[key];
    if (!handler) throw new Error(`Rota sem simulação: ${key}`);

    const contentType = request.headers()["content-type"] ?? "";
    const {
      status = 200,
      body,
      file,
    } = typeof handler === "function"
      ? handler(contentType.includes("json") ? request.postDataJSON() : null)
      : handler;

    if (file) {
      return route.fulfill({
        headers: { ...cors, "content-disposition": `attachment; filename="${file.name}"` },
        contentType: file.contentType,
        body: file.content,
      });
    }

    return route.fulfill({
      status,
      headers: cors,
      ...(status === 204
        ? {}
        : { contentType: "application/json", body: JSON.stringify(body ?? {}) }),
    });
  });
}

/** Captura em test-results/capturas, publicada como artefato no CI. */
export async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `test-results/capturas/${name}.png`, fullPage: true });
}

/** O que o usuário pode forçar sem a página ganhar rolagem horizontal. */
const STRESS = {
  // WCAG 1.4.4: o leiaute usa rem, então dobrar a fonte da raiz amplia tudo.
  1280: "html { font-size: 200%; }",
  1440: "html { font-size: 200%; }",
  // WCAG 1.4.12.
  320: "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }",
} as Record<number, string>;

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Todo controle visível é alcançado por Tab e mostra o foco (WCAG 2.1.1 e 2.4.7). */
async function expectKeyboardReach(page: Page, name: string): Promise<void> {
  const total = await page.evaluate(() => {
    const scope = document.querySelector<HTMLElement>("[role=alertdialog]") ?? document.body;
    // O percurso começa do início, onde quer que o foco tenha ficado.
    scope.tabIndex = -1;
    scope.focus();
    const items = [
      ...scope.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary"),
    ].filter(
      (el) =>
        !el.matches(":disabled") &&
        // tabindex -1 não entra no Tab: quem abre o controle é o botão (ex.: campo de logo).
        el.tabIndex !== -1 &&
        el.checkVisibility({ visibilityProperty: true }),
    );
    items.forEach((el, index) => (el.dataset.tab = String(index)));
    return items.length;
  });

  const seen = new Set<string>();
  for (let step = 0; step < total * 2 + 10 && seen.size < total; step += 1) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      // Depois do último controle o foco sai da página, mas `activeElement` não muda.
      if (!el.matches(":focus")) return null;
      // Campo de arquivo escondido: quem mostra o foco é o rótulo em volta.
      const shown = el.matches("input[type=file].sr-only") ? el.closest("label")! : el;
      return {
        id: el.dataset.tab,
        outline: getComputedStyle(shown).outlineStyle,
        label: el.textContent,
      };
    });
    if (hit?.id === undefined) continue;
    expect(hit.outline, `foco invisível em ${name}: ${hit.label}`).not.toBe("none");
    seen.add(hit.id);
  }
  expect(seen.size, `controles alcançados por Tab em ${name}`).toBe(total);
}

/**
 * axe, capturas em claro (1280, 1440, 390 e 320 px) e escuro (os mesmos), nenhuma
 * rolagem horizontal (nem com texto ampliado ou espaçado) e percurso por Tab.
 */
export async function check(page: Page, name: string): Promise<void> {
  const original = page.viewportSize()!;
  await page.emulateMedia({ colorScheme: "light" });
  // 320 px cobre o reflow do WCAG 1.4.10.
  for (const width of [1280, 1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await overflow(page), `rolagem em ${name} a ${width} px`).toBeLessThanOrEqual(0);
    await expectAccessible(page);
    await shot(page, `${name}-${width}`);
    if (STRESS[width]) {
      const style = await page.addStyleTag({ content: STRESS[width] });
      expect(await overflow(page), `texto ampliado em ${name} a ${width} px`).toBeLessThanOrEqual(
        0,
      );
      await style.evaluate((node) => (node as HTMLStyleElement).remove());
    }
  }

  await page.emulateMedia({ colorScheme: "dark" });
  for (const width of [1280, 1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await overflow(page), `rolagem escuro em ${name} a ${width} px`).toBeLessThanOrEqual(0);
    await expectAccessible(page);
    await shot(page, `${name}-dark-${width}`);
  }
  await page.emulateMedia({ colorScheme: "light" });

  await page.setViewportSize(original);
  await expectKeyboardReach(page, name);
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}
