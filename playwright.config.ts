import { defineConfig, devices } from "@playwright/test";

const real = Boolean(process.env.E2E_REAL_API);
// URL do painel já no ar (demonstração na Vercel): sem servidor local.
const remote = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  // O roteiro contra a API real só roda quando pedido (E2E_REAL_API=1), nunca no CI.
  testIgnore: real ? undefined : "**/real/**",
  testMatch: real ? "real/**/*.spec.ts" : "**/*.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  workers: real ? 1 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // Sempre `localhost`: o cookie e o domínio stateful da API dependem do nome.
    baseURL: remote ?? "http://localhost:3000",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    // Sem transições: o axe não mede contraste no meio de um fade.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: remote
    ? undefined
    : {
        command: "yarn build && yarn start",
        url: "http://localhost:3000/entrar",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
