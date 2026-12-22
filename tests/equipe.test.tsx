import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import TeamPage from "@/app/[slug]/pessoas/page";
import InvitationPage from "@/app/convite/page";
import { member, PIXEL, session } from "./factories";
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

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("A ONG precisa de uma coordenação");
    expect(alert).toHaveTextContent("Dê o perfil Coordenação a outra pessoa antes.");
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

  it("só cancela depois da confirmação, e a falha mantém o diálogo aberto", async () => {
    let deletes = 0;
    server.use(
      http.delete(url("/ongs/ong-aurora/invitations/i1"), () => {
        deletes += 1;
        return problem(429);
      }),
    );
    const { user } = renderInOng(<TeamPage />);
    const open = await screen.findByRole("button", { name: /Cancelar ?convite de lia/ });

    await user.click(open);
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deletes).toBe(0);

    await user.click(open);
    await user.click(screen.getByRole("button", { name: "Cancelar convite" }));
    await waitFor(() => expect(deletes).toBe(1));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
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
      await screen.findByText("Muitos convites em pouco tempo");

      if (next === "convite novo") {
        await user.click(screen.getByRole("button", { name: "Convidar" }));
        await user.type(screen.getByLabelText("E-mail"), "rafa@exemplo.org");
        await user.click(screen.getByRole("button", { name: "Enviar convite" }));
      } else if (next === "convite cancelado") {
        await user.click(screen.getByRole("button", { name: /Cancelar convite ?de lia/ }));
        await user.click(screen.getByRole("button", { name: "Cancelar convite" }));
      } else {
        await user.selectOptions(screen.getByLabelText("Perfil de Marina Exemplo"), "care");
        await user.click(screen.getByRole("button", { name: /Salvar ?perfil de Marina/ }));
      }

      await waitFor(() =>
        expect(screen.queryByText("Muitos convites em pouco tempo")).not.toBeInTheDocument(),
      );
    },
  );
});

describe("convite", () => {
  const info = (needs_password: boolean, logo_url: string | null = null) => ({
    data: {
      ong_name: "ONG Exemplo Aurora",
      color: "#0F766E",
      logo_url,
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

  it("para conta existente, pede a senha atual, aceita, entra e vai para o início", async () => {
    window.location.hash = "#outro-token";
    const calls: unknown[] = [];
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(false))),
      http.post(url("/auth/invitations/accept"), async ({ request }) => {
        calls.push(await request.json());
        return calls.length === 1
          ? problem(422, { errors: { password: ["Senha incorreta."] } })
          : new HttpResponse(null, { status: 204 });
      }),
      http.post(url("/auth/login"), () => HttpResponse.json({ data: session() })),
    );
    const { user } = renderWithApi(<InvitationPage />);
    const submit = await screen.findByRole("button", { name: "Entrar e aceitar" });

    await user.click(submit);
    const password = screen.getByLabelText("Senha");
    expect(password).toHaveAccessibleDescription("Erro: informe sua senha.");
    expect(calls).toHaveLength(0);

    await user.type(password, "errada-123");
    await user.click(submit);
    await waitFor(() => expect(password).toHaveAccessibleDescription(/Senha incorreta/));

    await user.clear(password);
    await user.type(password, "senha-atual-1");
    await user.click(submit);
    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith("/"));
    expect(calls.at(-1)).toEqual({ token: "outro-token", password: "senha-atual-1" });
  });

  it("desenha a cor e o logo da ONG; sem logo, o quadrado liso sem inicial", async () => {
    window.location.hash = "#marca";
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(true, PIXEL))),
    );
    const first = renderWithApi(<InvitationPage />);
    await first.user.type(await screen.findByLabelText("Nome"), "x");
    expect(document.querySelector("img[src='" + PIXEL + "']")).not.toBeNull();
    first.unmount();

    server.use(http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(true))));
    window.location.hash = "#marca";
    renderWithApi(<InvitationPage />);
    await screen.findByLabelText("Nome");
    const square = document.querySelector<HTMLElement>(".ong-brand");
    expect(square).not.toBeNull();
    expect(square).toHaveTextContent("");
    expect(square?.style.getPropertyValue("--brand-accent")).not.toBe("");
  });

  it("conta existente com convite vencido no aceite (404): mostra o convite inválido, sem tentar de novo", async () => {
    window.location.hash = "#vencido-depois";
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(false))),
      http.post(url("/auth/invitations/accept"), () => problem(404)),
    );
    const { user } = renderWithApi(<InvitationPage />);

    await user.type(await screen.findByLabelText("Senha"), "senha-atual-1");
    await user.click(screen.getByRole("button", { name: "Entrar e aceitar" }));

    expect(await screen.findByText("Convite inválido ou expirado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Aceitar convite|Tentar de novo/ })).toBeNull();
    expect(navigation.router.replace).not.toHaveBeenCalled();
  });

  it("conta existente com aceite recusado por erro de servidor: mostra o erro e fica na tela", async () => {
    window.location.hash = "#vencido-depois";
    server.use(
      csrf,
      http.post(url("/auth/invitations/show"), () => HttpResponse.json(info(false))),
      http.post(url("/auth/invitations/accept"), () => problem(500)),
    );
    const { user } = renderWithApi(<InvitationPage />);

    await user.type(await screen.findByLabelText("Senha"), "senha-atual-1");
    await user.click(screen.getByRole("button", { name: "Entrar e aceitar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível aceitar o convite",
    );
    expect(navigation.router.replace).not.toHaveBeenCalled();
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

describe("convidar pessoa: diálogo", () => {
  beforeEach(() => {
    server.use(
      csrf,
      http.get(url("/auth/me"), () => HttpResponse.json({ data: session() })),
      http.get(url("/ongs/ong-aurora/members"), () => HttpResponse.json({ data: [member()] })),
      http.get(url("/ongs/ong-aurora/invitations"), () => HttpResponse.json({ data: [] })),
    );
  });

  it("abre com o foco no e-mail", async () => {
    const { user } = renderInOng(<TeamPage />);

    await user.click(screen.getByRole("button", { name: "Convidar" }));

    expect(screen.getByLabelText("E-mail")).toHaveFocus();
  });

  it("Enter envia o convite pelo formulário", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(url("/ongs/ong-aurora/invitations"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(
          {
            data: {
              id: "i9",
              email: "rafa@exemplo.org",
              role: "care",
              expires_at: "2026-12-15T12:00:00Z",
            },
          },
          { status: 201 },
        );
      }),
    );
    const { user } = renderInOng(<TeamPage />);

    await user.click(screen.getByRole("button", { name: "Convidar" }));
    await user.type(screen.getByLabelText("E-mail"), "rafa@exemplo.org{Enter}");

    await waitFor(() => expect(bodies).toEqual([{ email: "rafa@exemplo.org", role: "care" }]));
  });

  it("422 do e-mail aparece uma vez, no campo", async () => {
    server.use(
      http.post(url("/ongs/ong-aurora/invitations"), () =>
        problem(422, {
          detail: "Confira os campos.",
          errors: { email: ["Esta pessoa já faz parte da equipe."] },
        }),
      ),
    );
    const { user } = renderInOng(<TeamPage />);

    await user.click(screen.getByRole("button", { name: "Convidar" }));
    await user.type(screen.getByLabelText("E-mail"), "marina@exemplo.org{Enter}");

    await waitFor(() =>
      expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
        "Esta pessoa já faz parte da equipe.",
      ),
    );
    expect(screen.getAllByText("Esta pessoa já faz parte da equipe.")).toHaveLength(1);
    expect(screen.queryByText("Confira os campos.")).not.toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("fechar zera o e-mail e o erro", async () => {
    server.use(
      http.post(url("/ongs/ong-aurora/invitations"), () =>
        problem(422, { errors: { email: ["Esta pessoa já faz parte da equipe."] } }),
      ),
    );
    const { user } = renderInOng(<TeamPage />);

    await user.click(screen.getByRole("button", { name: "Convidar" }));
    await user.type(screen.getByLabelText("E-mail"), "marina@exemplo.org{Enter}");
    await screen.findByText("Esta pessoa já faz parte da equipe.");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Convidar" }));

    expect(screen.getByLabelText("E-mail")).toHaveValue("");
    expect(screen.queryByText("Esta pessoa já faz parte da equipe.")).not.toBeInTheDocument();
  });

  it("não oferece Remover na própria linha", async () => {
    renderInOng(<TeamPage />);

    expect(await screen.findByText("(você)", { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remover/ })).not.toBeInTheDocument();
  });
});
