import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import AnimalsPage from "@/app/[slug]/animais/page";
import DataSubjectPage from "@/app/[slug]/interessados/titular/page";
import { adoptionRequest, animal } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

describe("lista de animais", () => {
  it("carrega a próxima página pelo cursor e filtra", async () => {
    server.use(
      http.get(url("/ongs/ong-aurora/animals"), ({ request }) => {
        const query = new URL(request.url).searchParams;
        if (query.get("status") === "adopted") {
          return HttpResponse.json({ data: [], next_cursor: null });
        }
        return query.get("cursor")
          ? HttpResponse.json({ data: [animal({ id: "a2", name: "Nuvem" })], next_cursor: null })
          : HttpResponse.json({ data: [animal()], next_cursor: "abc" });
      }),
    );
    const { user } = renderInOng(<AnimalsPage />);

    await user.click(await screen.findByRole("button", { name: "Carregar mais" }));
    expect(await screen.findByRole("link", { name: /Abrir ?Nuvem/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Abrir ?Biscoito/ })).toBeVisible();

    await user.selectOptions(screen.getByLabelText("Status"), "adopted");
    expect(await screen.findByText("Nenhum animal encontrado")).toBeVisible();
  });

  it("filtra mesmo sem URLSearchParams.size, como no Safari 16", async () => {
    vi.spyOn(URLSearchParams.prototype, "size", "get").mockReturnValue(undefined as never);
    server.use(
      http.get(url("/ongs/ong-aurora/animals"), ({ request }) => {
        const species = new URL(request.url).searchParams.get("species");
        return HttpResponse.json({ data: species ? [] : [animal()], next_cursor: null });
      }),
    );
    const { user } = renderInOng(<AnimalsPage />);

    await user.selectOptions(screen.getByLabelText("Espécie"), "cat");

    expect(await screen.findByText("Nenhum animal encontrado")).toBeVisible();
    vi.restoreAllMocks();
  });

  it("busca por nome junto com a espécie, na próxima página também, e limpa", async () => {
    const queries: string[] = [];
    server.use(
      http.get(url("/ongs/ong-aurora/animals"), ({ request }) => {
        const query = new URL(request.url).searchParams;
        queries.push(query.toString());
        if (query.get("search") === "zz") {
          return HttpResponse.json({ data: [], next_cursor: null });
        }
        return query.get("cursor")
          ? HttpResponse.json({ data: [animal({ id: "a2", name: "Nuvem" })], next_cursor: null })
          : HttpResponse.json({ data: [animal()], next_cursor: "abc" });
      }),
    );
    const { user } = renderInOng(<AnimalsPage />);

    await user.selectOptions(screen.getByLabelText("Espécie"), "dog");
    await user.type(screen.getByLabelText("Buscar por nome"), " bis ");
    await waitFor(() => expect(queries).toContain("search=bis&species=dog"));
    // Uma requisição por busca, não uma por tecla.
    expect(queries.some((query) => query.startsWith("search=b&"))).toBe(false);

    await user.click(await screen.findByRole("button", { name: "Carregar mais" }));
    await waitFor(() => expect(queries).toContain("search=bis&species=dog&cursor=abc"));

    await user.clear(screen.getByLabelText("Buscar por nome"));
    await user.type(screen.getByLabelText("Buscar por nome"), "zz");
    await user.click(await screen.findByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByLabelText("Buscar por nome")).toHaveValue("");
    expect(screen.getByLabelText("Espécie")).toHaveValue("");
    expect(await screen.findByRole("link", { name: /Abrir ?Biscoito/ })).toBeVisible();
  });

  it("oferece tentar de novo quando a lista falha", async () => {
    server.use(http.get(url("/ongs/ong-aurora/animals"), () => problem(500)));
    renderInOng(<AnimalsPage />);

    expect(await screen.findByRole("button", { name: "Tentar de novo" })).toBeVisible();
  });
});

describe("direitos do titular", () => {
  it("informa a exclusão parcial e mantém o que não foi apagado", async () => {
    const items = [adoptionRequest(), adoptionRequest({ id: "p2", animal_name: "Farofa" })];
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/adoption-requests/search"), () =>
        HttpResponse.json({ data: items }),
      ),
      http.delete(
        url("/ongs/ong-aurora/adoption-requests/p1"),
        () => new HttpResponse(null, { status: 204 }),
      ),
      http.delete(url("/ongs/ong-aurora/adoption-requests/p2"), () => problem(500)),
    );
    const { user } = renderInOng(<DataSubjectPage />);

    await user.type(screen.getByLabelText("Telefone com DDD"), "(00) 90000-0001");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.click(await screen.findByRole("button", { name: "Apagar todos" }));
    await user.click(screen.getByRole("button", { name: "Apagar 2 pedidos" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("1 de 2 pedidos apagados.");
    expect(screen.getByText("1 pedido encontrado")).toBeVisible();
  });

  it("valida o telefone antes de buscar", async () => {
    const { user } = renderInOng(<DataSubjectPage />);

    await user.type(screen.getByLabelText("Telefone com DDD"), "123");
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    expect(screen.getByLabelText("Telefone com DDD")).toHaveAccessibleDescription(
      "Informe DDD e número.",
    );
  });
});
