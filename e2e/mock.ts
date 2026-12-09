import type { Page, Route } from "@playwright/test";
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const API = "http://localhost:8000";

type Reply = { status?: number; body?: unknown };
export type Handlers = Record<string, Reply | ((body: unknown) => Reply)>;

const cors = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-credentials": "true",
};

/**
 * API simulada. As chaves são "MÉTODO /caminho" (sem `/api/v1`); rota não
 * prevista falha o teste, para nada passar sem querer.
 */
export async function mockApi(page: Page, handlers: Handlers): Promise<void> {
  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    if (pathname === "/sanctum/csrf-cookie") {
      return route.fulfill({ status: 204, headers: cors });
    }

    const key = `${request.method()} ${pathname.replace("/api/v1", "")}`;
    const handler = handlers[key];
    if (!handler) throw new Error(`Rota sem simulação: ${key}`);

    const contentType = request.headers()["content-type"] ?? "";
    const { status = 200, body } =
      typeof handler === "function"
        ? handler(contentType.includes("json") ? request.postDataJSON() : null)
        : handler;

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

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}
