import { readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

/**
 * Apoio ao roteiro contra o `ong-api` local e semeado. Nada daqui roda no CI.
 * A senha de demonstração é lida do seeder do repo irmão, nunca copiada.
 */
const API_REPO = path.resolve(process.env.ONG_API_DIR ?? "../ong-api");

export function demoPassword(): string {
  const seeder = readFileSync(`${API_REPO}/database/seeders/DatabaseSeeder.php`, "utf8");
  const match = seeder.match(/SENHA_DEMO = '([^']+)'/);
  if (!match) throw new Error("SENHA_DEMO não encontrada no seeder.");
  return match[1];
}

export async function loginAs(page: Page, email: string): Promise<void> {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(demoPassword());
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}
