import { expect, test } from "@playwright/test";
import { expectAccessible, shot } from "../mock";
import { loginAs } from "./api";

test("login real: sessão por cookie sobrevive ao recarregar e sai", async ({ page }) => {
  await loginAs(page, "financeiro@patas-do-vale.example");
  await expect(page).toHaveURL("/patas-do-vale/pix");

  await page.reload();
  await expect(page.getByRole("banner")).toContainText("Patas do Vale");
  await expectAccessible(page);
  await shot(page, "real-login-1280");

  await page.goto("/lar-dos-bigodes/pix");
  await expect(page.getByRole("heading", { name: "Não encontrado" })).toBeVisible();

  await page.goto("/patas-do-vale/pix");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/entrar");
  await page.goto("/patas-do-vale/pix");
  await expect(page).toHaveURL(/\/entrar\?voltar=/);
});
