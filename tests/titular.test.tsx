import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DataSubjectPage from "@/app/[slug]/interessados/titular/page";
import { adoptionRequest } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

const base = "/ongs/ong-aurora/adoption-requests";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

describe("titular: exportação", () => {
  const saved: string[] = [];
  const revoke = vi.fn();

  beforeEach(() => {
    saved.length = 0;
    revoke.mockClear();
    URL.createObjectURL = vi.fn(() => "blob:ficticio");
    URL.revokeObjectURL = revoke;
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(this.download);
    });
    server.use(
      csrf,
      http.post(url(`${base}/search`), () => HttpResponse.json({ data: [adoptionRequest()] })),
    );
  });

  async function search() {
    const view = renderInOng(<DataSubjectPage />);
    await view.user.type(screen.getByLabelText("Telefone do titular"), "00900000001");
    await view.user.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByLabelText("Formato");
    return view;
  }

  it.each([
    ["pdf", "application/pdf"],
    ["json", "application/json"],
    ["csv", "text/csv; charset=UTF-8"],
    ["xlsx", XLSX],
  ])("baixa em %s com o nome da API e solta a URL do arquivo", async (format, type) => {
    let body: unknown;
    let requested = "";
    server.use(
      http.post(url(`${base}/export`), async ({ request }) => {
        requested = request.url;
        body = await request.json();
        return new HttpResponse("conteudo", {
          headers: {
            "Content-Type": type,
            "Content-Disposition": `attachment; filename="dados-do-interessado.${format}"`,
          },
        });
      }),
    );
    const { user } = await search();

    await user.selectOptions(screen.getByLabelText("Formato"), format);
    await user.click(screen.getByRole("button", { name: "Exportar" }));

    await waitFor(() => expect(revoke).toHaveBeenCalledWith("blob:ficticio"));
    expect(saved).toEqual([`dados-do-interessado.${format}`]);
    expect(body).toEqual({ phone: "00900000001", format });
    expect(requested).not.toContain("00900000001");
  });

  it.each([
    ["falha da API", () => problem(500)],
    ["resposta de outro tipo", () => HttpResponse.html("<p>manutenção</p>")],
  ])("%s: avisa e não baixa nada", async (_, reply) => {
    server.use(http.post(url(`${base}/export`), reply));
    const { user } = await search();

    await user.click(screen.getByRole("button", { name: "Exportar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível exportar");
    expect(saved).toEqual([]);
  });

  it.each([
    [403, "Só a coordenação exporta."],
    [429, "Muitas exportações. Aguarde."],
  ])("erro %i: mostra o motivo da API", async (status, detail) => {
    server.use(http.post(url(`${base}/export`), () => problem(status, { detail })));
    const { user } = await search();

    await user.click(screen.getByRole("button", { name: "Exportar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
  });

  /** Segura a resposta até o teste soltar. */
  function gate() {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => (release = resolve));
    return { wait, release };
  }

  function expectSearchLocked(locked: boolean) {
    for (const element of [
      screen.getByLabelText("Telefone do titular"),
      screen.getByRole("button", { name: "Buscar" }),
    ]) {
      if (locked) expect(element).toBeDisabled();
      else expect(element).toBeEnabled();
    }
  }

  it("não deixa buscar outro titular enquanto exporta", async () => {
    const { wait, release } = gate();
    server.use(
      http.post(url(`${base}/export`), async () => {
        await wait;
        return new HttpResponse("conteudo", { headers: { "Content-Type": "application/pdf" } });
      }),
    );
    const { user } = await search();

    await user.click(screen.getByRole("button", { name: "Exportar" }));
    expectSearchLocked(true);

    release();
    await waitFor(() => expect(saved).toEqual(["dados-do-interessado.pdf"]));
    await waitFor(() => expectSearchLocked(false));
  });

  it("trava a busca enquanto apaga o restante, e o botão enquanto exporta", async () => {
    const retry = gate();
    const exporting = gate();
    let deletes = 0;
    server.use(
      // Dois pedidos: um falha e o outro sai, para haver "o restante".
      http.post(url(`${base}/search`), () =>
        HttpResponse.json({ data: [adoptionRequest(), adoptionRequest({ id: "p2" })] }),
      ),
      http.delete(url(`${base}/:id`), async () => {
        deletes += 1;
        if (deletes === 1) return problem(500);
        if (deletes === 2) return new HttpResponse(null, { status: 204 });
        await retry.wait;
        return new HttpResponse(null, { status: 204 });
      }),
      http.post(url(`${base}/export`), async () => {
        await exporting.wait;
        return problem(500);
      }),
    );
    const { user } = await search();
    await user.click(screen.getByRole("button", { name: "Apagar dados" }));
    await user.click(screen.getByRole("button", { name: "Apagar" }));
    const again = await screen.findByRole("button", { name: "Apagar o restante" });

    await user.click(screen.getByRole("button", { name: "Exportar" }));
    expect(again).toBeDisabled();
    exporting.release();
    await waitFor(() => expect(again).toBeEnabled());

    await user.click(again);
    expectSearchLocked(true);

    retry.release();
    expect(await screen.findByText("Dados apagados")).toBeVisible();
    expectSearchLocked(false);
  });
});

describe("titular: o telefone buscado fica na tela", () => {
  beforeEach(() => {
    server.use(
      csrf,
      http.post(url(`${base}/search`), () => HttpResponse.json({ data: [adoptionRequest()] })),
    );
  });

  it("não repete o número buscado, nem no diálogo de apagar", async () => {
    const { user } = renderInOng(<DataSubjectPage />);
    await user.type(screen.getByLabelText("Telefone do titular"), "00900000001");
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    expect(
      await screen.findByRole("heading", { name: "1 pedido deste telefone" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("(00) 90000-0001")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apagar dados" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "1 pedido será apagado. Não dá para desfazer.",
    );
  });

  it("trocar o telefone limpa o resultado: nada da busca anterior pode ser exportado ou apagado", async () => {
    const exported: unknown[] = [];
    server.use(
      http.post(url(`${base}/export`), async ({ request }) => {
        exported.push(await request.json());
        return new HttpResponse("x", { headers: { "Content-Type": "application/pdf" } });
      }),
    );
    const { user } = renderInOng(<DataSubjectPage />);
    const phone = screen.getByLabelText("Telefone do titular");
    await user.type(phone, "00900000001");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByRole("heading", { name: "1 pedido deste telefone" });

    await user.type(phone, "9");

    expect(
      screen.queryByRole("heading", { name: "1 pedido deste telefone" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Exportar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Apagar dados" })).not.toBeInTheDocument();
    expect(exported).toEqual([]);
  });
});
