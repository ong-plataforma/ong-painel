import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import AnimalPage from "@/app/[slug]/animais/[id]/page";
import NewAnimalPage from "@/app/[slug]/animais/novo/page";
import type { Animal, Role } from "@/lib/api/schemas";
import { animal } from "./factories";
import { navigation } from "./navigation";
import { renderInOng } from "./ong";
import { csrf, problem, server, url } from "./server";

const path = url("/ongs/ong-aurora/animals/a1");

function open(data: Animal, role: Role = "care") {
  server.use(
    csrf,
    http.get(path, () => HttpResponse.json({ data })),
  );
  return renderInOng(<AnimalPage />, { role }, { id: "a1" });
}

describe("cadastro de animal", () => {
  async function fillRequired(user: ReturnType<typeof renderInOng>["user"]) {
    await user.selectOptions(screen.getByLabelText("Espécie (obrigatório)"), "dog");
    await user.selectOptions(screen.getByLabelText("Sexo"), "male");
    await user.selectOptions(screen.getByLabelText("Porte"), "medium");
  }

  it("cria o rascunho com os campos do contrato e grava o status à parte", async () => {
    let body: unknown;
    let status: unknown;
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/animals"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: animal({ id: "novo" }) }, { status: 201 });
      }),
      http.put(url("/ongs/ong-aurora/animals/novo/status"), async ({ request }) => {
        status = await request.json();
        return HttpResponse.json({ data: animal({ id: "novo", status: "treatment" }) });
      }),
    );
    const { user } = renderInOng(<NewAnimalPage />);

    await user.type(screen.getByLabelText("Nome (obrigatório)"), "Biscoito");
    await fillRequired(user);
    await user.selectOptions(screen.getByLabelText("Status"), "treatment");
    await user.click(screen.getByLabelText("Castrado"));
    await user.type(screen.getByLabelText("Temperamento e convívio"), "Dócil");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(navigation.router.replace).toHaveBeenCalledWith("/ong-aurora/animais/novo"),
    );
    expect(body).toEqual({
      name: "Biscoito",
      species: "dog",
      sex: "male",
      size: "medium",
      approximate_age: null,
      story: null,
      neutered: true,
      // Caixa nunca marcada é "não informado", não "não".
      vaccinated: null,
      special_needs: null,
      temperament: "Dócil",
    });
    expect(status).toEqual({ status: "treatment" });
  });

  it("cadastra como Disponível, o padrão da API, sem gravar o status à parte", async () => {
    let puts = 0;
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/animals"), () =>
        HttpResponse.json({ data: animal({ id: "novo", status: "available" }) }, { status: 201 }),
      ),
      http.put(url("/ongs/ong-aurora/animals/novo/status"), () => {
        puts += 1;
        return HttpResponse.json({ data: animal({ id: "novo" }) });
      }),
    );
    const { user } = renderInOng(<NewAnimalPage />);

    expect(screen.getByLabelText("Status")).toHaveValue("available");
    await user.type(screen.getByLabelText("Nome (obrigatório)"), "Biscoito");
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(navigation.router.replace).toHaveBeenCalledWith("/ong-aurora/animais/novo"),
    );
    expect(puts).toBe(0);
  });

  it("pede os obrigatórios sem chamar a API e mostra o 422 no campo", async () => {
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/animals"), () =>
        problem(422, { errors: { name: ["O nome é longo demais."] } }),
      ),
    );
    const { user } = renderInOng(<NewAnimalPage />);
    const name = screen.getByLabelText("Nome (obrigatório)");

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(name).toHaveAccessibleDescription("Erro: informe o nome");
    expect(screen.getByLabelText("Porte")).toHaveAccessibleDescription("Erro: escolha o porte");
    expect(name).toHaveFocus();

    await user.type(name, "Biscoito");
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(name).toHaveAccessibleDescription("O nome é longo demais."));
  });

  it.each([
    [null, null, null],
    [false, false, false],
    [true, true, false],
  ])(
    "salvar com castrado %s: marcado %s, desmarcado grava %s",
    async (before, checked, expected) => {
      let body: { neutered?: unknown } = {};
      server.use(
        http.patch(path, async ({ request }) => {
          body = (await request.json()) as typeof body;
          return HttpResponse.json({ data: animal({ neutered: before }) });
        }),
      );
      const { user } = open(animal({ neutered: before }));
      const box = await screen.findByLabelText("Castrado");
      if (checked) await user.click(box);

      await user.click(screen.getByRole("button", { name: "Salvar" }));

      await waitFor(() => expect(body.neutered).toBe(expected));
    },
  );

  it("grava só o texto alternativo que mudou", async () => {
    const sent: unknown[] = [];
    const photos = [animal().photos[0], { ...animal().photos[0], id: "f2", is_cover: false }];
    server.use(
      http.patch(path, () => HttpResponse.json({ data: animal({ photos }) })),
      http.patch(`${path}/photos/:photo`, async ({ request, params }) => {
        sent.push([params.photo, await request.json()]);
        return HttpResponse.json({ data: animal({ photos }) });
      }),
    );
    const { user } = open(animal({ photos }));

    // Enter salva sem quebrar a linha: o campo é textarea só para o texto longo aparecer inteiro.
    await user.type(await screen.findByLabelText("Texto alternativo da foto 2"), "Deitado{Enter}");

    await waitFor(() => expect(sent).toEqual([["f2", { alt: "Deitado" }]]));
  });

  it("troca a capa e remove uma foto com confirmação", async () => {
    const first = animal().photos[0];
    const second = { ...first, id: "f2", is_cover: false };
    const swapped = [
      { ...second, is_cover: true },
      { ...first, is_cover: false },
    ];
    let patch: unknown;
    server.use(
      http.patch(`${path}/photos/f2`, async ({ request }) => {
        patch = await request.json();
        return HttpResponse.json({ data: animal({ photos: swapped }) });
      }),
      http.delete(`${path}/photos/f1`, () =>
        HttpResponse.json({ data: animal({ photos: [swapped[0]] }) }),
      ),
    );
    const { user } = open(animal({ photos: [first, second] }));

    await user.click(await screen.findByRole("button", { name: /Tornar capa ?a foto 2/ }));
    await waitFor(() => expect(patch).toEqual({ is_cover: true }));

    await user.click(await screen.findByRole("button", { name: /Remover ?foto 2/ }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() =>
      expect(screen.queryByLabelText("Texto alternativo da foto 2")).not.toBeInTheDocument(),
    );
  });

  it.each([
    ["foto.heic", "image/heic", 1000],
    ["enorme.jpg", "image/jpeg", 11 * 1024 * 1024],
  ])("recusa %s antes de enviar", async (name, type, size) => {
    // Sem handler de envio: uma requisição de upload falharia o teste.
    open(animal());
    const file = new File([new Uint8Array(size)], name, { type });
    const input = await screen.findByLabelText("Adicionar mais fotos");

    // `fireEvent` ignora o `accept`, como quem escolhe "todos os arquivos".
    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Foto não enviada");
    expect(alert).toHaveTextContent(name);
    expect(alert).toHaveTextContent("Use JPG, PNG ou WebP de até 10 MB, no máximo 10 fotos.");
  });

  it("mostra o motivo da API quando ela recusa a foto", async () => {
    server.use(
      csrf,
      http.post(`${path}/photos`, () =>
        problem(422, { errors: { photo: ["A imagem tem pixels demais."] } }),
      ),
    );
    open(animal());
    const file = new File(["x"], "grande.jpg", { type: "image/jpeg" });

    fireEvent.change(await screen.findByLabelText("Adicionar mais fotos"), {
      target: { files: [file] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "grande.jpg: A imagem tem pixels demais.",
    );
  });

  it("não oferece a décima primeira foto", async () => {
    const photos = Array.from({ length: 10 }, (_, i) => ({
      ...animal().photos[0],
      id: `f${i}`,
      is_cover: i === 0,
    }));
    open(animal({ photos }));

    expect(await screen.findByText(/^10 de 10 fotos\./)).toBeVisible();
    expect(screen.getByText(/localização e outros metadados são removidos/)).toBeVisible();
    expect(screen.queryByLabelText("Adicionar mais fotos")).not.toBeInTheDocument();
  });

  it("não envia para análise com mudança não salva", async () => {
    // Sem handler de /submit: um envio falharia o teste.
    server.use(
      csrf,
      http.patch(path, () => HttpResponse.json({ data: animal({ name: "Paçoca" }) })),
    );
    const { user } = open(animal());
    const send = await screen.findByRole("button", { name: "Enviar para análise" });
    const name = screen.getByLabelText("Nome (obrigatório)");

    await user.clear(name);
    await user.type(name, "Paçoca");
    expect(send).toBeDisabled();
    // Sem texto visível; o motivo vai para leitor de tela pela descrição do botão.
    expect(send).toHaveAccessibleDescription("Salve as mudanças antes de enviar.");
    expect(screen.queryByText("Salve as mudanças antes de enviar.")).toHaveClass("sr-only");

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(send).toBeEnabled());
    expect(send).not.toHaveAttribute("aria-describedby");
  });

  it("envia só o que cabe e avisa o limite de cada arquivo que sobrou", async () => {
    let uploads = 0;
    const photos = Array.from({ length: 8 }, (_, i) => ({
      ...animal().photos[0],
      id: `f${i}`,
      is_cover: i === 0,
    }));
    server.use(
      csrf,
      http.post(`${path}/photos`, () => {
        uploads += 1;
        return HttpResponse.json({ data: animal({ photos }) });
      }),
    );
    open(animal({ photos }));
    // Duas sobram: cada uma aparece com o nome do arquivo.
    const files = Array.from(
      { length: 4 },
      () => new File(["x"], "IMG.jpg", { type: "image/jpeg" }),
    );

    fireEvent.change(await screen.findByLabelText("Adicionar mais fotos"), { target: { files } });

    expect(
      await screen.findAllByText("IMG.jpg: Use JPG, PNG ou WebP de até 10 MB, no máximo 10 fotos."),
    ).toHaveLength(2);
    expect(uploads).toBe(2);
    // Escolher foto não conta como mudança não salva.
    expect(screen.getByRole("button", { name: "Enviar para análise" })).toBeEnabled();
  });

  it("avisa quem não é coordenação que editar um publicado o tira do catálogo", async () => {
    open(animal({ publication: "published" }));

    expect(await screen.findByText("Salvar tira o animal do catálogo")).toBeVisible();
    expect(screen.getByRole("button", { name: "Enviar para análise" })).toBeDisabled();
  });

  it("não avisa a coordenação", async () => {
    open(animal({ publication: "published" }), "coordinator");

    await screen.findByRole("heading", { name: "Editar animal" });
    expect(screen.queryByText("Salvar tira o animal do catálogo")).not.toBeInTheDocument();
  });

  it("mostra o motivo da devolução e envia a versão vista para análise", async () => {
    let body: unknown;
    server.use(
      csrf,
      http.post(`${path}/submit`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: animal({ publication: "review" }) });
      }),
    );
    const { user } = open(animal({ return_reason: "A foto está escura." }));
    expect(await screen.findByText("A foto está escura.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Enviar para análise" }));

    expect(await screen.findByText("Em análise")).toBeVisible();
    expect(body).toEqual({ version: "v1" });
  });

  it("recarrega os campos quando o animal mudou antes do envio", async () => {
    let current = animal();
    server.use(
      csrf,
      http.get(path, () => HttpResponse.json({ data: current })),
      http.post(`${path}/submit`, () => {
        current = animal({ name: "Paçoca", version: "v2" });
        return problem(409, { type: "/problems/animal-changed" });
      }),
    );
    const { user } = renderInOng(<AnimalPage />, { role: "care" }, { id: "a1" });

    await user.click(await screen.findByRole("button", { name: "Enviar para análise" }));

    expect(await screen.findByText("Este animal mudou")).toBeVisible();
    await waitFor(() => expect(screen.getByLabelText("Nome (obrigatório)")).toHaveValue("Paçoca"));
  });

  it("apaga o rascunho com confirmação e volta para a lista", async () => {
    let deleted = false;
    server.use(
      csrf,
      http.get(path, () => HttpResponse.json({ data: animal({ publication: "draft" }) })),
      http.delete(path, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderInOng(<AnimalPage />, { role: "care" }, { id: "a1" });

    await user.click(await screen.findByRole("button", { name: "Apagar rascunho" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Apagar" }),
    );

    await waitFor(() =>
      expect(navigation.router.replace).toHaveBeenCalledWith("/ong-aurora/animais"),
    );
    expect(deleted).toBe(true);
  });

  it("recarrega o animal quando outra pessoa já o enviou para análise (409)", async () => {
    let sent = false;
    server.use(
      csrf,
      http.get(path, () =>
        HttpResponse.json({
          data: animal({ publication: sent ? "review" : "draft" }),
        }),
      ),
      http.delete(path, () => {
        sent = true;
        return problem(409);
      }),
    );
    const { user } = renderInOng(<AnimalPage />, { role: "care" }, { id: "a1" });

    await user.click(await screen.findByRole("button", { name: "Apagar rascunho" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Apagar" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Apagar rascunho" })).not.toBeInTheDocument(),
    );
    expect(navigation.router.replace).not.toHaveBeenCalled();
  });

  it("não oferece apagar depois que o animal foi publicado", async () => {
    open(animal({ publication: "published" }));

    await screen.findByRole("heading", { name: "Editar animal" });
    expect(screen.queryByRole("button", { name: "Apagar rascunho" })).not.toBeInTheDocument();
  });

  it("diz que não encontrou o animal de outra ONG", async () => {
    server.use(http.get(path, () => problem(404)));
    renderInOng(<AnimalPage />, {}, { id: "a1" });

    expect(await screen.findByRole("alert")).toHaveTextContent("Animal não encontrado");
    // Regressão: a tela ficava sem título de documento (axe, no roteiro real).
    expect(document.title).toContain("Animal não encontrado");
  });
});
