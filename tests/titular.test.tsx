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
    await view.user.type(screen.getByLabelText("Telefone com DDD"), "00900000001");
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
});
