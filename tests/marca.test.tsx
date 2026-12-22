import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import BrandPage from "@/app/[slug]/marca/page";
import type { Ong } from "@/lib/api/schemas";
import { fullOng, PIXEL, session } from "./factories";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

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

    await user.type(screen.getByLabelText("Nome da ONG"), " Nova");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[0].body).toEqual({ whatsapp: null });
    expect(calls[1].body).not.toHaveProperty("whatsapp");
  });

  it("não apaga o WhatsApp por campo vazio no Salvar", async () => {
    const calls = api();
    const { user } = renderInOng(<BrandPage />);

    await user.clear(await screen.findByLabelText("WhatsApp"));
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(screen.getByLabelText("WhatsApp")).toHaveAccessibleDescription(/use Apagar WhatsApp/);
    expect(calls).toEqual([]);
  });

  it("apaga o logo com confirmação, sem perder o que ainda não foi salvo", async () => {
    const calls = api({ logo_url: PIXEL });
    const { user } = renderInOng(<BrandPage />);

    await user.type(await screen.findByLabelText("Nome da ONG"), " Nova");
    await user.click(screen.getByRole("button", { name: "Apagar logo" }));
    await user.click(screen.getByRole("button", { name: "Apagar" }));

    expect(await screen.findByText(/Nenhum logo cadastrado/)).toBeInTheDocument();
    expect(calls).toEqual([{ method: "DELETE" }]);
    expect(screen.getByLabelText("Nome da ONG")).toHaveValue("ONG Exemplo Aurora Nova");
  });
});

describe("marca: logo", () => {
  it("mostra a miniatura do logo atual (UC007 passo 1)", async () => {
    api({ logo_url: PIXEL });
    renderInOng(<BrandPage />);

    expect(await screen.findByAltText("Logo atual da ONG")).toHaveAttribute("src", PIXEL);
  });

  function logoInput() {
    return screen.getByLabelText("Logo");
  }

  it("recusa tipo errado e arquivo acima de 5 MB sem enviar nada", async () => {
    const calls = api();
    renderInOng(<BrandPage />);
    await screen.findByLabelText("Nome da ONG");

    fireEvent.change(logoInput(), {
      target: { files: [new File(["x"], "logo.gif", { type: "image/gif" })] },
    });
    expect(await screen.findByText("Envie uma imagem. O logo atual foi mantido.")).toBeVisible();

    fireEvent.change(logoInput(), {
      target: {
        files: [
          new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.png", { type: "image/png" }),
        ],
      },
    });
    expect(
      await screen.findByText("Envie uma imagem de até 5 MB. O logo atual foi mantido."),
    ).toBeVisible();
    expect(calls).toEqual([]);
  });

  it("422 da API mostra o motivo e mantém o logo anterior", async () => {
    api({ logo_url: PIXEL });
    server.use(
      http.post(url("/ongs/ong-aurora/logo"), () =>
        problem(422, { detail: "Imagem com dimensões não suportadas." }),
      ),
    );
    renderInOng(<BrandPage />);
    await screen.findByLabelText("Nome da ONG");

    fireEvent.change(logoInput(), {
      target: { files: [new File(["x"], "logo.png", { type: "image/png" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Imagem com dimensões não suportadas.",
    );
    // O logo atual continua valendo: ainda dá para apagá-lo.
    expect(screen.getByRole("button", { name: "Apagar logo" })).toBeVisible();
  });

  it("desabilita Salvar enquanto o logo está sendo enviado", async () => {
    api();
    let release!: () => void;
    const wait = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.post(url("/ongs/ong-aurora/logo"), async () => {
        await wait;
        return HttpResponse.json({ data: fullOng({ logo_url: PIXEL }) });
      }),
    );
    const { user } = renderInOng(<BrandPage />);
    await user.type(await screen.findByLabelText("Nome da ONG"), " Nova");

    fireEvent.change(logoInput(), {
      target: { files: [new File(["x"], "logo.png", { type: "image/png" })] },
    });

    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled());
    release();
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled());
  });
});

describe("marca: cor e aviso", () => {
  it("Restaurar padrão fica desabilitado com a cor padrão em maiúsculas (TC-UC007-12)", async () => {
    api({ color: "#0F766E" });
    renderInOng(<BrandPage />);

    expect(await screen.findByRole("button", { name: "Restaurar padrão" })).toBeDisabled();
  });

  it("Restaurar padrão volta à cor padrão e atualiza as duas prévias", async () => {
    api({ color: "#2F7D5B" });
    const { user } = renderInOng(<BrandPage />);
    await screen.findByLabelText("Nome da ONG");
    const before = [screen.getByTestId("previa"), screen.getByTestId("previa-escuro")].map((el) =>
      el.getAttribute("style"),
    );

    await user.click(screen.getByRole("button", { name: "Restaurar padrão" }));

    expect(screen.getByLabelText("Cor da ONG")).toHaveValue("#0f766e");
    expect(screen.getByRole("button", { name: "Restaurar padrão" })).toBeDisabled();
    const after = [screen.getByTestId("previa"), screen.getByTestId("previa-escuro")].map((el) =>
      el.getAttribute("style"),
    );
    expect(after[0]).not.toEqual(before[0]);
    expect(after[1]).not.toEqual(before[1]);
  });

  it("anuncia 'Marca salva' uma vez só", async () => {
    api();
    const { user } = renderInOng(<BrandPage />);

    const save = await screen.findByRole("button", { name: "Salvar" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("Nome da ONG"), " Nova");
    await user.click(save);

    expect(await screen.findByText("Marca salva")).toBeVisible();
    await waitFor(() => expect(save).toBeDisabled());
    expect(screen.getAllByText(/Marca salva/)).toHaveLength(1);
  });
});

describe("marca: aviso de contraste", () => {
  it.each([
    ["#0f766e", "No tema escuro"],
    ["#facc15", "No tema claro"],
    ["#2f7d5b", "Nos temas claro e escuro"],
    ["#2f7", null],
  ])("com a cor %s", async (color, where) => {
    api();
    renderInOng(<BrandPage />);
    fireEvent.change(await screen.findByLabelText("Cor da ONG"), { target: { value: color } });
    if (where) expect(screen.getByText(new RegExp(`^${where}, ajustamos`))).toBeInTheDocument();
    else expect(screen.queryByText("Sua cor foi mantida")).not.toBeInTheDocument();
  });
});
