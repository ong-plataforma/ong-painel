import { cleanup, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import NewPasswordPage from "@/app/nova-senha/page";
import ForgotPasswordPage from "@/app/recuperar-senha/page";
import { renderWithApi } from "./render";
import { csrf, problem, server, url } from "./server";

const noContent = () => new HttpResponse(null, { status: 204 });

describe("recuperar senha", () => {
  async function ask(email: string) {
    const { user } = renderWithApi(<ForgotPasswordPage />);
    await user.type(screen.getByLabelText("E-mail"), email);
    await user.click(screen.getByRole("button", { name: "Enviar link" }));
  }

  it("recusa e-mail mal formado sem chamar a API", async () => {
    await ask("ana@");

    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Erro: informe um e-mail válido.",
    );
  });

  it("manda o e-mail no corpo e confirma sem dizer se há conta", async () => {
    let body: unknown;
    server.use(
      csrf,
      http.post(url("/auth/password/forgot"), async ({ request }) => {
        body = await request.json();
        return noContent();
      }),
    );

    await ask("ninguem@exemplo.org");

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Se houver uma conta com esse e-mail, o link chega em instantes.",
    );
    expect(body).toEqual({ email: "ninguem@exemplo.org" });
  });

  it.each([
    [429, "status", "Muitas tentativas"],
    [500, "alert", "Não deu para enviar"],
  ])("explica o erro %s e deixa tentar de novo", async (status, role, message) => {
    server.use(
      csrf,
      http.post(url("/auth/password/forgot"), () => problem(status)),
    );

    await ask("ana@exemplo.org");

    expect(await screen.findByRole(role)).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Enviar link" })).toBeEnabled();
  });
});

describe("nova senha", () => {
  async function save(user: ReturnType<typeof renderWithApi>["user"], password: string) {
    await user.type(await screen.findByLabelText("Nova senha"), password);
    await user.type(screen.getByLabelText("Repita a nova senha"), password);
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
  }

  it("marca os critérios e não envia senha fora da regra", async () => {
    window.location.hash = "#token-a";
    const { user } = renderWithApi(<NewPasswordPage />);

    await save(user, "abc");

    const items = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual([
      "Ao menos 8 caracteres: falta",
      "Ao menos uma letra: cumprido",
      "Ao menos um número: falta",
    ]);
    expect(screen.getByLabelText("Nova senha")).toHaveFocus();
  });

  it("anuncia quantos critérios já foram cumpridos", async () => {
    window.location.hash = "#token-f";
    const { user } = renderWithApi(<NewPasswordPage />);

    await user.type(await screen.findByLabelText("Nova senha"), "abc");
    const live = screen.getByText("1 de 3 requisitos cumpridos");
    expect(live).toHaveAttribute("aria-live", "polite");

    await user.type(screen.getByLabelText("Nova senha"), "defgh1");
    expect(live).toHaveTextContent("3 de 3 requisitos cumpridos");
  });

  it("no 429 explica e deixa tentar de novo", async () => {
    window.location.hash = "#token-g";
    server.use(
      csrf,
      http.post(url("/auth/password/reset"), () => problem(429)),
    );
    const { user } = renderWithApi(<NewPasswordPage />);

    await save(user, "senha-nova-1");

    expect(await screen.findByRole("alert")).toHaveTextContent("Muitas tentativas.");
    expect(screen.getByRole("button", { name: "Salvar nova senha" })).toBeEnabled();
  });

  it("mostra a senha quando pedem", async () => {
    window.location.hash = "#token-b";
    const { user } = renderWithApi(<NewPasswordPage />);

    await user.click(await screen.findByRole("button", { name: "Mostrar senha" }));

    expect(screen.getByLabelText("Nova senha")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Repita a nova senha")).toHaveAttribute("type", "password");
  });

  it("tira o token da barra e o manda só no corpo", async () => {
    window.location.hash = "#token-c";
    const calls: { url: string; body: unknown }[] = [];
    server.use(
      csrf,
      http.post(url("/auth/password/reset"), async ({ request }) => {
        calls.push({ url: request.url, body: await request.json() });
        return noContent();
      }),
    );
    const { user } = renderWithApi(<NewPasswordPage />);

    await save(user, "senha-nova-1");

    expect(await screen.findByRole("heading", { name: "Senha trocada" })).toBeVisible();
    expect(window.location.hash).toBe("");
    expect(calls).toEqual([
      { url: url("/auth/password/reset"), body: { token: "token-c", password: "senha-nova-1" } },
    ]);
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });

  it("com link vencido, oferece pedir outro", async () => {
    window.location.hash = "#token-d";
    server.use(
      csrf,
      http.post(url("/auth/password/reset"), () => problem(404)),
    );
    const { user } = renderWithApi(<NewPasswordPage />);

    await save(user, "senha-nova-1");

    expect(await screen.findByRole("alert")).toHaveTextContent("Link vencido ou já usado");
    expect(screen.getByRole("link", { name: "Pedir novo link" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );

    // De volta à tela sem o fragmento, o token morto não reaparece.
    cleanup();
    renderWithApi(<NewPasswordPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Link vencido ou já usado");
  });

  it("no 422 mostra o erro no campo e o token continua valendo", async () => {
    window.location.hash = "#token-e";
    server.use(
      csrf,
      http.post(url("/auth/password/reset"), () =>
        problem(422, { errors: { password: ["Erro: senha recusada."] } }),
      ),
    );
    const { user } = renderWithApi(<NewPasswordPage />);

    await save(user, "senha-nova-1");

    await waitFor(() =>
      expect(screen.getByLabelText("Nova senha")).toHaveAccessibleDescription(/senha recusada/),
    );
  });
});
