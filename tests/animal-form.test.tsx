import { fireEvent, screen, waitFor } from "@testing-library/react";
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
  it("cria o rascunho com os campos do contrato", async () => {
    let body: unknown;
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/animals"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: animal({ id: "novo" }) }, { status: 201 });
      }),
    );
    const { user } = renderInOng(<NewAnimalPage />);

    await user.type(screen.getByLabelText("Nome"), "Biscoito");
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));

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
    });
  });

  it("pede o nome sem chamar a API e mostra o 422 no campo", async () => {
    server.use(
      csrf,
      http.post(url("/ongs/ong-aurora/animals"), () =>
        problem(422, { errors: { name: ["O nome é longo demais."] } }),
      ),
    );
    const { user } = renderInOng(<NewAnimalPage />);

    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription("Informe o nome.");
    expect(screen.getByLabelText("Nome")).toHaveFocus();

    await user.type(screen.getByLabelText("Nome"), "Biscoito");
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription("O nome é longo demais."),
    );
  });

  it.each([
    ["foto.heic", "image/heic", 1000],
    ["enorme.jpg", "image/jpeg", 6 * 1024 * 1024],
  ])("recusa %s antes de enviar", async (name, type, size) => {
    // Sem handler de envio: uma requisição de upload falharia o teste.
    open(animal());
    const file = new File([new Uint8Array(size)], name, { type });
    const input = await screen.findByLabelText("Adicionar foto");

    // `fireEvent` ignora o `accept`, como quem escolhe "todos os arquivos".
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByRole("alert")).toHaveTextContent(`${name} não foi enviada.`);
  });

  it("não oferece a sétima foto", async () => {
    const photos = Array.from({ length: 6 }, (_, i) => ({
      ...animal().photos[0],
      id: `f${i}`,
    }));
    open(animal({ photos }));

    expect(await screen.findByRole("heading", { name: "Fotos (6 de 6)" })).toBeVisible();
    expect(screen.queryByLabelText("Adicionar foto")).not.toBeInTheDocument();
  });

  it("avisa quem não é coordenação que editar um publicado o tira do catálogo", async () => {
    open(animal({ publication: "published" }));

    expect(await screen.findByText("Editar tira este animal do catálogo.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Enviar para análise" })).not.toBeInTheDocument();
  });

  it("não avisa a coordenação", async () => {
    open(animal({ publication: "published" }), "coordinator");

    await screen.findByRole("heading", { name: "Biscoito" });
    expect(screen.queryByText("Editar tira este animal do catálogo.")).not.toBeInTheDocument();
  });

  it("mostra o motivo da devolução e envia de novo para análise", async () => {
    server.use(
      http.post(`${path}/submit`, () =>
        HttpResponse.json({ data: animal({ publication: "review" }) }),
      ),
    );
    const { user } = open(animal({ return_reason: "A foto está escura." }));
    expect(await screen.findByText("Motivo: A foto está escura.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Enviar para análise" }));

    expect(await screen.findByText("Em análise")).toBeVisible();
  });

  it("diz que não encontrou o animal de outra ONG", async () => {
    server.use(http.get(path, () => problem(404)));
    renderInOng(<AnimalPage />, {}, { id: "a1" });

    expect(await screen.findByRole("alert")).toHaveTextContent("Animal não encontrado.");
    // Regressão: a tela ficava sem título de documento (axe, no roteiro real).
    expect(document.title).toContain("Animal não encontrado");
  });
});
