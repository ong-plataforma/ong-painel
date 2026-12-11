import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import LoginPage from "@/app/entrar/page";
import { session } from "./factories";
import { navigation } from "./navigation";
import { renderWithApi } from "./render";
import { csrf, problem, server, url } from "./server";

async function fill(user: ReturnType<typeof renderWithApi>["user"]) {
  await user.type(screen.getByLabelText("E-mail"), "marina@exemplo.org");
  await user.type(screen.getByLabelText("Senha"), "senha-ficticia");
  await user.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("entrar", () => {
  it("valida antes de chamar a API e foca o primeiro erro", async () => {
    const { user } = renderWithApi(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Erro: informe um e-mail válido.",
    );
  });

  it("volta para a página de onde a pessoa saiu", async () => {
    navigation.search = new URLSearchParams({ voltar: "/ong-aurora/pix" });
    server.use(
      csrf,
      http.post(url("/auth/login"), () => HttpResponse.json({ data: session() })),
    );
    const { user } = renderWithApi(<LoginPage />);

    await fill(user);

    expect(navigation.router.replace).toHaveBeenCalledWith("/ong-aurora/pix");
  });

  it.each([
    [422, "alert", "E-mail ou senha incorretos"],
    [429, "status", "Muitas tentativas"],
    [500, "alert", "Sem conexão"],
  ])("explica o erro %s", async (status, role, message) => {
    server.use(
      csrf,
      http.post(url("/auth/login"), () => problem(status)),
    );
    const { user } = renderWithApi(<LoginPage />);

    await fill(user);

    expect(await screen.findByRole(role)).toHaveTextContent(message);
  });

  it("depois do 429 o Entrar segue ativo, como no quadro", async () => {
    server.use(
      csrf,
      http.post(url("/auth/login"), () => problem(429)),
    );
    const { user } = renderWithApi(<LoginPage />);

    await fill(user);

    expect(await screen.findByRole("status")).toHaveTextContent("Muitas tentativas");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });
});
