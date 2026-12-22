import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

/**
 * Apoio ao roteiro contra o `ong-api` local e semeado. Nada daqui roda no CI.
 * A senha de demonstração é lida do seeder do repo irmão, nunca copiada.
 */
const API_REPO = path.resolve(process.env.ONG_API_DIR ?? "../ong-api");
// Remoto: a API é o próprio painel (rewrite), então a base é vazia.
export const API = process.env.E2E_BASE_URL ? "" : "http://localhost:8000";

export function demoPassword(): string {
  const seeder = readFileSync(`${API_REPO}/database/seeders/DatabaseSeeder.php`, "utf8");
  const match = seeder.match(/DEMO_PASSWORD = '([^']+)'/);
  if (!match) throw new Error("DEMO_PASSWORD não encontrada no seeder.");
  return match[1];
}

export async function loginAs(page: Page, email: string): Promise<void> {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(demoPassword());
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

/** Chamada à API de dentro da página, com o cookie e o CSRF da sessão dela. */
export async function inPage(
  page: Page,
  method: string,
  route: string,
  body?: unknown,
): Promise<{ status: number; body: unknown }> {
  return page.evaluate(
    async ({ api, method, route, body }) => {
      const options: RequestInit = { credentials: "include", referrerPolicy: "same-origin" };
      if (method !== "GET") await fetch(`${api}/sanctum/csrf-cookie`, options);
      const token = document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? "";
      const response = await fetch(`${api}/api/v1${route}`, {
        ...options,
        method,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": decodeURIComponent(token),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    },
    { api: API, method, route, body },
  );
}

/** Texto do log de e-mail: local, ou remoto com `E2E_LOG_SSH` (argumentos do `ssh`, até o host). */
function mailLog(): string {
  const ssh = process.env.E2E_LOG_SSH;
  if (ssh) {
    return execFileSync(
      "ssh",
      [...ssh.split(" "), "sudo sh -c 'cat $(ls -tr /var/www/ong-api/storage/logs/*.log)'"],
      {
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        timeout: 30_000,
      },
    );
  }
  const dir = `${API_REPO}/storage/logs`;
  return readdirSync(dir)
    .filter((name) => name.endsWith(".log"))
    .sort((a, b) => statSync(`${dir}/${a}`).mtimeMs - statSync(`${dir}/${b}`).mtimeMs)
    .map((name) => readFileSync(`${dir}/${name}`, "utf8"))
    .join("\n");
}

/** Token do último convite no log de e-mail (nunca impresso nem salvo). */
export function lastInviteToken(): string {
  // E-mail em quoted-printable pode quebrar a linha no meio do link.
  const text = mailLog().replace(/=\r?\n/g, "");
  const token = [...text.matchAll(/\/convite#([A-Za-z0-9]+)/g)].at(-1)?.[1];
  if (!token) throw new Error("Nenhum convite no log do ong-api.");
  return token;
}

/**
 * O seed não tem ninguém em duas ONGs. A coordenação de `slug` convida `email`
 * (conta que já existe) e o convite é aceito pelo link do log. Idempotente.
 */
export async function ensureMember(page: Page, slug: string, email: string): Promise<void> {
  const members = await inPage(page, "GET", `/ongs/${slug}/members`);
  const { data } = members.body as { data: { email: string }[] };
  if (data.some((member) => member.email === email)) return;

  const invite = await inPage(page, "POST", `/ongs/${slug}/invitations`, {
    email,
    role: "coordinator",
  });
  expect(invite.status).toBe(201);
  const accept = await inPage(page, "POST", "/auth/invitations/accept", {
    token: lastInviteToken(),
    password: demoPassword(),
  });
  expect(accept.status).toBe(204);
}
