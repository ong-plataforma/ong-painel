import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import ReviewPage from "@/app/[slug]/analise/[id]/page";
import type { Animal } from "@/lib/api/schemas";
import { animal, PIXEL } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

const path = url("/ongs/ong-aurora/animals/a1");
const inReview = (extra: Partial<Animal> = {}) => animal({ publication: "review", ...extra });

function open(read: () => Animal) {
  server.use(
    csrf,
    http.get(path, () => HttpResponse.json({ data: read() })),
  );
  return renderInOng(<ReviewPage />, {}, { id: "a1" });
}

const checkbox = () => screen.findByLabelText("Conferi os dados e as fotos");
const publishButton = () => screen.getByRole("button", { name: "Publicar" });

describe("análise do animal", () => {
  it("só publica depois da caixa marcada, enviando a versão conferida", async () => {
    let body: unknown;
    server.use(
      http.post(`${path}/publish`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: animal({ publication: "published" }) });
      }),
    );
    const { user } = open(() => inReview({ neutered: true, vaccinated: false }));

    expect(await screen.findByText(/Saúde: castrado, não vacinado/)).toBeVisible();
    expect(publishButton()).toBeDisabled();
    await user.click(await checkbox());
    await user.click(publishButton());

    expect(await screen.findByText("Animal publicado")).toBeVisible();
    expect(body).toEqual({ review_checked: true, version: "v1" });
  });

  it("mostra o texto alternativo e a capa de cada foto, para quem confere (UC012)", async () => {
    open(() =>
      inReview({
        photos: [
          {
            id: "f1",
            url: PIXEL,
            thumbnail_url: PIXEL,
            alt: "Cão caramelo deitado",
            is_cover: true,
          },
          { id: "f2", url: PIXEL, thumbnail_url: PIXEL, alt: null, is_cover: false },
        ],
      }),
    );

    expect(await screen.findByText("Capa · Cão caramelo deitado")).toBeVisible();
    expect(screen.getByText("Sem texto alternativo")).toBeVisible();
  });

  it("quando o animal mudou, recarrega e pede nova conferência", async () => {
    let current = inReview();
    server.use(
      http.post(`${path}/publish`, () => {
        current = inReview({ story: "Texto novo.", version: "v2" });
        return problem(409, { type: "/problems/animal-changed" });
      }),
    );
    const { user } = open(() => current);

    await user.click(await checkbox());
    await user.click(publishButton());

    expect(await screen.findByText("O animal mudou")).toBeVisible();
    expect(await screen.findByText("História: Texto novo.")).toBeVisible();
    expect(await checkbox()).not.toBeChecked();
    expect(publishButton()).toBeDisabled();
  });

  it("diz que outra pessoa já decidiu", async () => {
    let current = inReview();
    server.use(
      http.post(`${path}/publish`, () => {
        current = animal({ publication: "published" });
        return problem(409);
      }),
    );
    const { user } = open(() => current);

    await user.click(await checkbox());
    await user.click(publishButton());

    expect(await screen.findByText("Este animal já não está em análise")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Publicar" })).not.toBeInTheDocument();
  });

  it("exige o motivo para devolver", async () => {
    let body: unknown;
    server.use(
      http.post(`${path}/return`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: animal() });
      }),
    );
    const { user } = open(() => inReview());

    await user.click(await screen.findByRole("button", { name: "Devolver" }));
    const reason = screen.getByLabelText("Motivo da devolução");
    expect(reason).toHaveAccessibleDescription(/Erro: escreva o motivo da devolução/);

    await user.type(reason, "A foto está escura.");
    await user.click(screen.getByRole("button", { name: "Devolver" }));

    await waitFor(() => expect(body).toEqual({ reason: "A foto está escura." }));
    expect(await screen.findByText("Animal devolvido")).toBeVisible();
  });
});
