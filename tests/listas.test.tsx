import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import AnimalsPage from "@/app/[slug]/animais/page";
import RequestPage from "@/app/[slug]/interessados/[id]/page";
import QueuePage from "@/app/[slug]/interessados/page";
import DataSubjectPage from "@/app/[slug]/interessados/titular/page";
import { adoptionRequest, animal } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

describe("lista de animais", () => {
  it("pagina com Próxima e Anterior mantendo a pilha de cursores e filtra", async () => {
    server.use(
      http.get(url("/ongs/ong-aurora/animals"), ({ request }) => {
        const query = new URL(request.url).searchParams;
        if (query.get("status") === "adopted") {
          return HttpResponse.json({ data: [], next_cursor: null, total: 0 });
        }
        return query.get("cursor")
          ? HttpResponse.json({
              data: [animal({ id: "a2", name: "Nuvem" })],
              next_cursor: null,
              total: 25,
            })
          : HttpResponse.json({ data: [animal()], next_cursor: "abc", total: 25 });
      }),
    );
    const { user } = renderInOng(<AnimalsPage />);

    const table = await screen.findByRole("table");
    expect(within(table).getByRole("link", { name: "Biscoito" })).toBeVisible();
    expect(screen.getByText("1 a 1 de 25 animais")).toBeVisible();
    expect(screen.getByRole("button", { name: "Anterior" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Próxima" }));
    expect(await within(table).findByRole("link", { name: "Nuvem" })).toBeVisible();
    expect(screen.getByText("25 a 25 de 25 animais")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(await within(table).findByRole("link", { name: "Biscoito" })).toBeVisible();
    expect(screen.getByText("1 a 1 de 25 animais")).toBeVisible();

    await user.selectOptions(screen.getByLabelText("Status"), "adopted");
    expect(await screen.findByText("Nenhum animal encontrado")).toBeVisible();
  });

  it("filtra mesmo sem URLSearchParams.size, como no Safari 16", async () => {
    vi.spyOn(URLSearchParams.prototype, "size", "get").mockReturnValue(undefined as never);
    server.use(
      http.get(url("/ongs/ong-aurora/animals"), ({ request }) => {
        const species = new URL(request.url).searchParams.get("species");
        return HttpResponse.json({
          data: species ? [] : [animal()],
          next_cursor: null,
          total: species ? 0 : 1,
        });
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
          return HttpResponse.json({ data: [], next_cursor: null, total: 0 });
        }
        return query.get("cursor")
          ? HttpResponse.json({
              data: [animal({ id: "a2", name: "Nuvem" })],
              next_cursor: null,
              total: 25,
            })
          : HttpResponse.json({ data: [animal()], next_cursor: "abc", total: 25 });
      }),
    );
    const { user } = renderInOng(<AnimalsPage />);

    await user.selectOptions(screen.getByLabelText("Espécie"), "dog");
    await user.type(screen.getByLabelText("Buscar por nome"), " bis ");
    await waitFor(() => expect(queries).toContain("search=bis&species=dog"));
    // Uma requisição por busca, não uma por tecla.
    expect(queries.some((query) => query.startsWith("search=b&"))).toBe(false);

    await user.click(await screen.findByRole("button", { name: "Próxima" }));
    await waitFor(() => expect(queries).toContain("search=bis&species=dog&cursor=abc"));

    await user.clear(screen.getByLabelText("Buscar por nome"));
    await user.type(screen.getByLabelText("Buscar por nome"), "zz");
    await user.click(await screen.findByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByLabelText("Buscar por nome")).toHaveValue("");
    expect(screen.getByLabelText("Espécie")).toHaveValue("");
    const table = await screen.findByRole("table");
    expect(within(table).getByRole("link", { name: "Biscoito" })).toBeVisible();
  });

  it("oferece tentar de novo quando a lista falha", async () => {
    server.use(http.get(url("/ongs/ong-aurora/animals"), () => problem(500)));
    renderInOng(<AnimalsPage />);

    expect(await screen.findByRole("button", { name: "Tentar de novo" })).toBeVisible();
  });
});

describe("fila de interessados", () => {
  it("filtra pelo seletor, pagina e abre o pedido só com o id na URL", async () => {
    server.use(
      http.get(url("/ongs/ong-aurora/adoption-requests"), ({ request }) => {
        const query = new URL(request.url).searchParams;
        if (query.get("status") === "rejected") {
          return HttpResponse.json({ data: [], next_cursor: null });
        }
        return query.get("cursor")
          ? HttpResponse.json({
              data: [adoptionRequest({ id: "p2", name: "Carlos Fictício", animal_name: "Nuvem" })],
              next_cursor: null,
            })
          : HttpResponse.json({ data: [adoptionRequest()], next_cursor: "next-1" });
      }),
    );
    const { user } = renderInOng(<QueuePage />);

    const link = await screen.findByRole("link", { name: /Joana Fictícia/ });
    expect(link).toHaveAttribute("href", "/ong-aurora/interessados/p1");
    expect(screen.getByText("1 a 1 pedidos")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Próxima" }));
    expect(await screen.findByRole("link", { name: /Carlos Fictício/ })).toBeVisible();

    await user.selectOptions(screen.getByLabelText("Situação"), "rejected");
    expect(await screen.findByText("Nenhum pedido nesta situação")).toBeVisible();
  });

  it("busca o pedido percorrendo páginas e trata 409 ao aprovar", async () => {
    server.use(
      csrf,
      http.get(url("/ongs/ong-aurora/adoption-requests"), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        return cursor
          ? HttpResponse.json({
              data: [adoptionRequest({ id: "p2", name: "Carlos Fictício", animal_name: "Mel" })],
              next_cursor: null,
            })
          : HttpResponse.json({ data: [adoptionRequest()], next_cursor: "page-2" });
      }),
      http.get(url("/ongs/ong-aurora/animals/a1"), () =>
        HttpResponse.json({ data: animal({ name: "Mel", sex: "female" }) }),
      ),
      http.patch(url("/ongs/ong-aurora/adoption-requests/p2"), () => problem(409)),
    );
    const { user } = renderInOng(<RequestPage />, {}, { id: "p2" });

    expect(await screen.findByRole("heading", { name: "Carlos Fictício" })).toBeVisible();
    expect(await screen.findByText(/Mel · Cachorro/)).toBeVisible();

    await user.selectOptions(screen.getByLabelText("Situação"), "approved");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await user.click(screen.getByRole("button", { name: "Aprovar" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Mel já foi adotada");
  });

  it("mostra não encontrado quando o id não está em nenhuma página", async () => {
    server.use(
      http.get(url("/ongs/ong-aurora/adoption-requests"), () =>
        HttpResponse.json({ data: [], next_cursor: null }),
      ),
    );
    renderInOng(<RequestPage />, {}, { id: "inexistente" });

    expect(await screen.findByRole("heading", { name: "Não encontrado" })).toBeVisible();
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
    await user.click(await screen.findByRole("button", { name: "Apagar dados" }));
    await user.click(screen.getByRole("button", { name: "Apagar" }));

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
