import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import CampaignsPage from "@/app/[slug]/campanhas/page";
import PixPage from "@/app/[slug]/pix/page";
import { campanha, ongCompleta } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

describe("Pix", () => {
  const reads = [
    csrf,
    http.get(url("/ongs/ong-aurora"), () => HttpResponse.json({ data: ongCompleta() })),
    http.get(url("/ongs/ong-aurora/pix/changes"), () => HttpResponse.json({ data: [] })),
  ];

  it.each(["123.456.789-09", "marina@exemplo.org", "+5500900000000"])(
    "recusa %s sem abrir a confirmação nem chamar a API",
    async (key) => {
      server.use(...reads);
      const { user } = renderInOng(<PixPage />, { perfil: "financeiro" });

      await user.type(await screen.findByLabelText("Chave Pix"), `${key}{Enter}`);

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Chave Pix")).toHaveAccessibleDescription(
        /Use um CNPJ ou uma chave aleatória\.$/,
      );
    },
  );

  it("confirma, envia só os dígitos e mostra no campo a recusa da API", async () => {
    let body: unknown;
    server.use(
      ...reads,
      http.put(url("/ongs/ong-aurora/pix"), async ({ request }) => {
        body = await request.json();
        return problem(422, { errors: { chave_pix: ["Informe um CNPJ válido."] } });
      }),
    );
    const { user } = renderInOng(<PixPage />, { perfil: "financeiro" });

    await user.type(await screen.findByLabelText("Chave Pix"), "11.222.333/0001-00");
    await user.click(screen.getByRole("button", { name: "Salvar chave" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("11.222.333/0001-00");
    await user.click(screen.getByRole("button", { name: "Trocar chave" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Chave Pix")).toHaveAccessibleDescription(
        /Informe um CNPJ válido\.$/,
      ),
    );
    expect(body).toEqual({ tipo_chave_pix: "cnpj", chave_pix: "11222333000100" });
  });
});

describe("campanhas", () => {
  it("envia reais como centavos", async () => {
    const bodies: unknown[] = [];
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [campanha()] })),
      http.patch(url("/ongs/ong-aurora/campaigns/c1"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: campanha() });
      }),
    );
    const { user } = renderInOng(<CampaignsPage />, { perfil: "financeiro" });

    const field = await screen.findByLabelText("Arrecadado até agora (R$)");
    expect(field).toHaveValue("1.250,00");
    await user.clear(field);
    await user.type(field, "1.800,50");
    await user.click(screen.getByRole("button", { name: /Atualizar valor/ }));
    await user.click(screen.getByRole("button", { name: /Encerrar/ }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies).toEqual([{ arrecadado_centavos: 180050 }, { ativa: false }]);
  });

  it("não cria campanha com meta zero", async () => {
    server.use(http.get(url("/ongs/ong-aurora/campaigns"), () => HttpResponse.json({ data: [] })));
    const { user } = renderInOng(<CampaignsPage />, { perfil: "financeiro" });

    await user.click(await screen.findByRole("button", { name: "Criar campanha" }));
    await user.type(screen.getByLabelText("Título"), "Castração");
    await user.type(screen.getByLabelText("Meta (R$)"), "0");
    await user.click(screen.getByRole("button", { name: "Criar campanha" }));

    expect(screen.getByLabelText("Meta (R$)")).toHaveAccessibleDescription(
      "A meta precisa ser maior que zero.",
    );
  });
});
