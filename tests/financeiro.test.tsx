import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import CampaignsPage from "@/app/[slug]/campanhas/page";
import PixPage from "@/app/[slug]/pix/page";
import { campaign, fullOng } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

describe("Pix", () => {
  const reads = [
    csrf,
    http.get(url("/ongs/ong-aurora"), () => HttpResponse.json({ data: fullOng() })),
    http.get(url("/ongs/ong-aurora/pix/changes"), () => HttpResponse.json({ data: [] })),
  ];

  it.each(["123.456.789-09", "marina@exemplo.org", "+5500900000000"])(
    "recusa %s sem abrir a confirmação nem chamar a API",
    async (key) => {
      server.use(...reads);
      const { user } = renderInOng(<PixPage />, { role: "finance" });

      await user.type(await screen.findByLabelText("Nova chave"), `${key}{Enter}`);

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent("Esse tipo de chave não é aceito");
    },
  );

  it("diz no campo quando o CNPJ está incompleto", async () => {
    server.use(...reads);
    const { user } = renderInOng(<PixPage />, { role: "finance" });

    await user.type(await screen.findByLabelText("Nova chave"), "11222333{Enter}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nova chave")).toHaveAccessibleDescription(
      "Erro: o CNPJ tem 14 números",
    );
  });

  it("confirma, envia só os dígitos e mostra no campo a recusa da API", async () => {
    let body: unknown;
    server.use(
      ...reads,
      http.put(url("/ongs/ong-aurora/pix"), async ({ request }) => {
        body = await request.json();
        return problem(422, { errors: { pix_key: ["Informe um CNPJ válido."] } });
      }),
    );
    const { user } = renderInOng(<PixPage />, { role: "finance" });

    await user.type(await screen.findByLabelText("Nova chave"), "11.222.333/0001-00");
    await user.click(screen.getByRole("button", { name: "Trocar chave" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("11.222.333/0001-00");
    await user.click(screen.getByRole("button", { name: "Confirmar troca" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Nova chave")).toHaveAccessibleDescription(
        /Informe um CNPJ válido\.$/,
      ),
    );
    expect(body).toEqual({ pix_key_type: "cnpj", pix_key: "11222333000100" });
  });
});

describe("campanhas", () => {
  it("envia reais como centavos ao editar e encerra pelo cartão", async () => {
    const bodies: unknown[] = [];
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [campaign()] })),
      http.patch(url("/ongs/ong-aurora/campaigns/c1"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: campaign() });
      }),
    );
    const { user } = renderInOng(<CampaignsPage />, { role: "finance" });

    await user.click(await screen.findByRole("button", { name: /Editar ?Ração/ }));
    const field = screen.getByLabelText("Arrecadado (R$)");
    expect(field).toHaveValue("1.250,00");
    await user.clear(field);
    await user.type(field, "1.800,50");
    await user.click(screen.getByRole("button", { name: "Salvar campanha" }));
    await user.click(await screen.findByRole("button", { name: /Encerrar ?Ração/ }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies).toEqual([
      {
        title: "Ração do inverno",
        description: "Ração para três meses de abrigo.",
        goal_cents: 300000,
        raised_cents: 180050,
      },
      { active: false },
    ]);
  });

  it("na edição, arrecadado apagado mantém o valor atual em vez de zerar", async () => {
    const bodies: unknown[] = [];
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [campaign()] })),
      http.patch(url("/ongs/ong-aurora/campaigns/c1"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: campaign() });
      }),
    );
    const { user } = renderInOng(<CampaignsPage />, { role: "finance" });

    await user.click(await screen.findByRole("button", { name: /Editar ?Ração/ }));
    await user.clear(screen.getByLabelText("Arrecadado (R$)"));
    await user.click(screen.getByRole("button", { name: "Salvar campanha" }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ raised_cents: 125000 });
  });

  it("na criação, arrecadado vazio envia zero", async () => {
    const bodies: unknown[] = [];
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [] })),
      http.post(url("/ongs/ong-aurora/campaigns"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: campaign() });
      }),
    );
    const { user } = renderInOng(<CampaignsPage />, { role: "finance" });

    await user.click(await screen.findByRole("button", { name: "Nova campanha" }));
    await user.type(screen.getByLabelText("Título"), "Castração");
    await user.type(screen.getByLabelText("Meta (R$)"), "1.000,00");
    await user.click(screen.getByRole("button", { name: "Salvar campanha" }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ goal_cents: 100000, raised_cents: 0 });
  });

  it("não cria campanha com meta zero", async () => {
    server.use(http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [] })));
    const { user } = renderInOng(<CampaignsPage />, { role: "finance" });

    await user.click(await screen.findByRole("button", { name: "Nova campanha" }));
    await user.type(screen.getByLabelText("Título"), "Castração");
    await user.type(screen.getByLabelText("Meta (R$)"), "0");
    await user.click(screen.getByRole("button", { name: "Salvar campanha" }));

    expect(screen.getByLabelText("Meta (R$)")).toHaveAccessibleDescription(
      /Erro: use o formato 1\.250,00$/,
    );
  });

  it("exclui só depois de confirmar", async () => {
    let campaigns = [campaign()];
    let deletes = 0;
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: campaigns })),
      http.delete(url("/ongs/ong-aurora/campaigns/c1"), () => {
        deletes += 1;
        campaigns = [];
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderInOng(<CampaignsPage />, { role: "finance" });
    const trigger = await screen.findByRole("button", { name: /Excluir ?Ração/ });

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(deletes).toBe(0);

    await user.click(trigger);
    await user.dblClick(screen.getByRole("button", { name: "Excluir" }));

    expect(await screen.findByText("Nenhuma campanha")).toBeInTheDocument();
    expect(deletes).toBe(1);
  });
});
