import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import BrandPage from "@/app/[slug]/marca/page";
import type { Ong } from "@/lib/api/schemas";
import { fullOng, PIXEL, session } from "./factories";
import { renderInOng } from "./ong";
import { csrf, server, url } from "./server";

function api(start: Partial<Ong> = {}) {
  let ong = fullOng(start);
  const calls: { method: string; body?: unknown }[] = [];
  server.use(
    csrf,
    http.get(url("/auth/me"), () => HttpResponse.json({ data: session() })),
    http.get(url("/ongs/ong-aurora"), () => HttpResponse.json({ data: ong })),
    http.patch(url("/ongs/ong-aurora"), async ({ request }) => {
      const body = (await request.json()) as Partial<Ong>;
      calls.push({ method: "PATCH", body });
      ong = { ...ong, ...body };
      return HttpResponse.json({ data: ong });
    }),
    http.delete(url("/ongs/ong-aurora/logo"), () => {
      calls.push({ method: "DELETE" });
      ong = { ...ong, logo_url: null };
      return HttpResponse.json({ data: ong });
    }),
  );
  return calls;
}

describe("marca: apagar", () => {
  it("apaga o WhatsApp com confirmação e o Salvar seguinte não o traz de volta", async () => {
    const calls = api();
    const { user } = renderInOng(<BrandPage />);

    await user.click(await screen.findByRole("button", { name: "Apagar WhatsApp" }));
    expect(calls).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Apagar" }));

    await waitFor(() => expect(screen.getByLabelText("WhatsApp")).toHaveValue(""));
    expect(screen.queryByRole("button", { name: "Apagar WhatsApp" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Salvar marca" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[0].body).toEqual({ whatsapp: null });
    expect(calls[1].body).not.toHaveProperty("whatsapp");
  });

  it("não apaga o WhatsApp por campo vazio no Salvar", async () => {
    const calls = api();
    const { user } = renderInOng(<BrandPage />);

    await user.clear(await screen.findByLabelText("WhatsApp"));
    await user.click(screen.getByRole("button", { name: "Salvar marca" }));

    expect(screen.getByLabelText("WhatsApp")).toHaveAccessibleDescription(/use Apagar WhatsApp/);
    expect(calls).toEqual([]);
  });

  it("apaga o logo com confirmação, sem perder o que ainda não foi salvo", async () => {
    const calls = api({ logo_url: PIXEL });
    const { user } = renderInOng(<BrandPage />);

    await user.type(await screen.findByLabelText("Nome da ONG"), " Nova");
    await user.click(screen.getByRole("button", { name: "Apagar logo" }));
    await user.click(screen.getByRole("button", { name: "Apagar" }));

    expect(await screen.findByText("Nenhum logo cadastrado")).toBeInTheDocument();
    expect(calls).toEqual([{ method: "DELETE" }]);
    expect(screen.getByLabelText("Nome da ONG")).toHaveValue("ONG Exemplo Aurora Nova");
  });
});
