import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import TeamPage from "@/app/[slug]/pessoas/page";
import InvitationPage from "@/app/convite/page";
import { member, session } from "./factories";
import { navigation } from "./navigation";
import { renderInOng } from "./ong";
import { renderWithApi } from "./render";
import { csrf, problem, server, url } from "./server";

describe("pessoas", () => {
  beforeEach(() => {
    server.use(
      csrf,
      http.get(url("/auth/me"), () => HttpResponse.json({ data: session() })),
      http.get(url("/ongs/ong-aurora/members"), () => HttpResponse.json({ data: [member()] })),
      http.get(url("/ongs/ong-aurora/invitations"), () => HttpResponse.json({ data: [] })),
    );
  });

  it("explica por que a última coordenação não muda de perfil", async () => {
    server.use(
      http.patch(url("/ongs/ong-aurora/members/m1"), () =>
        problem(409, { detail: "A ONG precisa de pelo menos uma pessoa na coordenação." }),
      ),
    );
    const { user } = renderInOng(<TeamPage />);

    const select = await screen.findByLabelText("Perfil de Marina Exemplo");
    await user.selectOptions(select, "care");
    await user.click(screen.getByRole("button", { name: /Salvar ?perfil de Marina/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A ONG precisa de pelo menos uma pessoa na coordenação.",
    );
  });

  it("mostra no campo o 422 de quem já é da equipe", async () => {
    server.use(
      http.post(url("/ongs/ong-aurora/invitations"), () =>
        problem(422, { errors: { email: ["Esta pessoa já faz parte da equipe."] } }),
      ),
    );
    const { user } = renderInOng(<TeamPage />);

    await user.click(screen.getByRole("button", { name: "Convidar" }));
    await user.type(screen.getByLabelText("E-mail"), "marina@exemplo.org");
    await user.click(screen.getByRole("button", { name: "Enviar convite" }));

    await waitFor(() =>
      expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
        "Esta pessoa já faz parte da equipe.",
      ),
    );
  });
});

describe("reenviar convite", () => {
  const invite = {
    id: "i1",
    email: "lia@exemplo.org",
    role: "care",
    expires_at: "2026-12-15T12:00:00Z",
  };

  beforeEach(() => {
    server.use(
      csrf,
      http.get(url("/auth/me"), () => HttpResponse.json({ data: session() })),
      http.get(url("/ongs/ong-aurora/members"), () => HttpResponse.json({ data: [member()] })),
      http.get(url("/ongs/ong-aurora/invitations"), () => HttpResponse.json({ data: [invite] })),
    );
  });

  it.each([
    [201, "Convite reenviado"],
    [404, "Pessoa ou convite não encontrado"],
    [409, "Esta pessoa já faz parte da equipe."],
    [429, "Muitos convites em pouco tempo"],
  ])("avisa o resultado %i e chama a API uma vez, só com o id", async (status, text) => {
    const urls: string[] = [];
    server.use(
      http.post(url("/ongs/ong-aurora/invitations/i1/resend"), ({ request }) => {
        urls.push(request.url);
        return status === 201
          ? HttpResponse.json({ data: { ...invite, id: "i2" } }, { status })
          : problem(status, { detail: "Esta pessoa já faz parte da equipe." });
      }),
    );
    const { user } = renderInOng(<TeamPage />);

    await user.dblClick(await screen.findByRole("button", { name: /Reenviar ?convite de lia/ }));

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(urls).toHaveLength(1);
    expect(urls[0]).not.toContain("lia");
  });

  it.each(["convite novo", "convite cancelado", "perfil alterado"])(
    "o aviso do reenvio sai depois de %s",
    async (next) => {
      server.use(
        http.post(url("/ongs/ong-aurora/invitations/i1/resend"), () => problem(429)),
        http.post(url("/ongs/ong-aurora/invitations"), () =>
          HttpResponse.json({ data: invite }, { status: 201 }),
        ),
        http.delete(
          url("/ongs/ong-aurora/invitations/i1"),
          () => new HttpResponse(null, { status: 204 }),
        ),
        http.patch(
          url("/ongs/ong-aurora/members/m1"),
          () => new HttpResponse(null, { status: 204 }),
        ),
      );
      const { user } = renderInOng(<TeamPage />);
      await user.click(await screen.findByRole("button", { name: /Reenviar ?convite de lia/ }));
      const notice = await screen.findByText("Muitos convites em pouco tempo");

      if (next === "convite novo") {
        await user.click(screen.getByRole("button", { name: "Convidar" }));
        await user.type(screen.getByLabelText("E-mail"), "rafa@exemplo.org");
        await user.click(screen.getByRole("button", { name: "Enviar convite" }));
      } else if (next === "convite cancelado") {
        await user.click(screen.getByRole("button", { name: /Cancelar convite ?de lia/ }));
      } else {
        await user.selectOptions(screen.getByLabelText("Perfil de Marina Exemplo"), "care");
        await user.click(screen.getByRole("button", { name: /Salvar ?perfil de Marina/ }));
      }

      await waitFor(() => expect(notice).not.toBeInTheDocument());
    },
  );
});

describe("convite", () => {
  const info = (needs_password: boolean) => ({
    data: {
      ong_name: "ONG Exemplo Aurora",
      email: "rafa@exemplo.org",
      role: "care",
      needs_password,
    },
  });

  it("cria a conta, entra e manda o token só no corpo", async () => {
    window.location.hash = "#token-ficticio";
    const urls: string[] = [];
    const bodies: unknown[] = [];
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), async ({ request }) => {
        urls.push(request.url);
        bodies.push(await request.json());
        return HttpResponse.json(info(true));
      }),
      http.post(url("/auth/invitations/accept"), async ({ request }) => {
        bodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
      http.post(url("/auth/login"), () => HttpResponse.json({ data: session() })),
    );
    const { user } = renderWithApi(<InvitationPage />);

    await user.type(await screen.findByLabelText("Nome"), "Rafa Exemplo");
    expect(screen.getByLabelText("E-mail do convite")).toHaveValue("rafa@exemplo.org");
    expect(screen.getByLabelText("E-mail do convite")).toBeDisabled();
    const password = screen.getByLabelText("Senha");
    const confirmation = screen.getByLabelText("Confirmar senha");
    await user.type(password, "curta");
    await user.click(screen.getByRole("button", { name: "Criar conta e entrar" }));
    expect(password).toHaveAccessibleDescription(/a senha não cumpre os requisitos/);
    expect(confirmation).toHaveAccessibleDescription("Erro: as senhas não coincidem");
    expect(bodies).toHaveLength(1);

    await user.type(password, "-senha-1");
    await user.type(confirmation, "curta-senha-1");
    await user.click(screen.getByRole("button", { name: "Criar conta e entrar" }));

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith("/"));
    expect(window.location.hash).toBe("");
    expect(urls.join()).not.toContain("token-ficticio");
    expect(bodies[1]).toEqual({
      token: "token-ficticio",
      name: "Rafa Exemplo",
      password: "curta-senha-1",
    });
  });

  it("para conta existente, só aceita e leva ao login", async () => {
    window.location.hash = "#outro-token";
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(false))),
      http.post(url("/auth/invitations/accept"), () => new HttpResponse(null, { status: 204 })),
    );
    const { user } = renderWithApi(<InvitationPage />);

    await user.click(await screen.findByRole("button", { name: "Aceitar convite" }));

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith("/entrar"));
  });

  it("diz quando o convite não vale mais", async () => {
    window.location.hash = "#vencido";
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => problem(404)),
    );
    renderWithApi(<InvitationPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Convite inválido ou expirado");
  });
});
