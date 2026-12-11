import { expect, test, type Page } from "@playwright/test";
import type { Animal, Photo } from "../lib/api/schemas";
import { animal, session } from "../tests/factories";
import { check, mockApi, shot } from "./mock";

const base = "/ongs/ong-aurora/animals";

const photo = (id: string, extra: Partial<Photo> = {}): Photo => ({
  ...animal().photos[0],
  id,
  is_cover: false,
  ...extra,
});

const draft = (extra: Partial<Animal> = {}) =>
  animal({ name: "Nuvem", sex: "female", approximate_age: "2 anos", photos: [], ...extra });

/**
 * Gera no navegador um PNG de 27 MP, como o de um celular, escolhe-o no campo e
 * devolve o que o painel mandou para a API.
 */
async function sendLargePhoto(page: Page) {
  return page.evaluate(async () => {
    const original = window.fetch;
    const sent = new Promise<[string, number, number]>((done) => {
      window.fetch = async (input, init) => {
        const file = init?.body instanceof FormData ? init.body.get("photo") : null;
        if (file instanceof File) {
          window.fetch = original;
          const bitmap = await createImageBitmap(file);
          done([file.type, bitmap.width, bitmap.height]);
        }
        return original(input, init);
      };
    });

    const canvas = Object.assign(document.createElement("canvas"), { width: 6000, height: 4500 });
    canvas.getContext("2d")!.fillRect(0, 0, 100, 100);
    const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), "image/png"));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], "grande.png", { type: "image/png" }));
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return sent;
  });
}

test("US-04 e US-05: cadastra, envia, devolve, reenvia e publica", async ({ page }) => {
  test.setTimeout(120_000);
  // Estado da API simulada, para a jornada ver o resultado de cada ação.
  let current: Animal | null = null;
  const sent: Record<string, unknown> = {};
  const move = (extra: Partial<Animal>) => {
    current = { ...current!, ...extra };
    return { body: { data: current } };
  };
  const list = (publication?: string) => () => {
    const items = current && (!publication || current.publication === publication) ? [current] : [];
    return {
      body: {
        data: items,
        next_cursor: null,
        total: items.length,
      },
    };
  };
  const record = (key: string, extra: Partial<Animal>) => (body: unknown) => {
    sent[key] = body;
    return move(extra);
  };

  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}`]: () => list()(),
    [`GET ${base}?search=zz`]: { body: { data: [], next_cursor: null, total: 0 } },
    [`GET ${base}?search=nu&species=dog`]: () => list()(),
    [`GET ${base}?search=nu`]: () => list()(),
    [`GET ${base}?publication=review`]: () => list("review")(),
    [`POST ${base}`]: (body) => {
      sent.create = body;
      current = draft();
      return { status: 201, body: { data: current } };
    },
    [`GET ${base}/a1`]: () => ({ body: { data: current } }),
    [`PATCH ${base}/a1`]: () => move({}),
    [`POST ${base}/a1/photos`]: () => {
      const count = current!.photos.length;
      return {
        ...move({ photos: [...current!.photos, photo(`f${count + 1}`, { is_cover: !count })] }),
        status: 201,
      };
    },
    [`PATCH ${base}/a1/photos/f2`]: (body) => {
      const change = body as { is_cover?: true; alt?: string };
      sent[change.is_cover ? "cover" : "alt"] = body;
      const [first, second] = current!.photos;
      return move({
        photos: change.is_cover
          ? [
              { ...second, is_cover: true },
              { ...first, is_cover: false },
            ]
          : current!.photos.map((p) => (p.id === "f2" ? { ...p, alt: change.alt! } : p)),
      });
    },
    [`POST ${base}/a1/submit`]: record("submit", { publication: "review", return_reason: null }),
    [`POST ${base}/a1/return`]: record("return", {
      publication: "draft",
      return_reason: "A foto está escura.",
    }),
    [`POST ${base}/a1/publish`]: record("publish", { publication: "published" }),
    [`PUT ${base}/a1/status`]: record("status", { status: "treatment" }),
  });

  await page.goto("/ong-aurora/animais");
  await expect(page.getByRole("heading", { name: "Nenhum animal cadastrado" })).toBeVisible();
  await check(page, "animais-vazio");

  await page.getByRole("link", { name: "Novo animal" }).first().click();
  await expect(page.getByRole("heading", { name: "Novo animal" })).toBeVisible();
  await check(page, "animal-novo");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Corrija os campos destacados")).toBeVisible();
  await check(page, "animal-novo-erro");
  await page.getByLabel("Nome (obrigatório)").fill("Nuvem");
  await page.getByLabel("Espécie (obrigatório)").selectOption("dog");
  await page.getByLabel("Sexo").selectOption("female");
  await page.getByLabel("Porte").selectOption("medium");
  await page.getByLabel("Vacinado").check();
  await page.getByLabel("Temperamento e convívio").fill("Calma e curiosa.");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page).toHaveURL("/ong-aurora/animais/a1");
  expect(sent.create).toMatchObject({
    vaccinated: true,
    neutered: null,
    temperament: "Calma e curiosa.",
  });
  await expect(page.getByText("Até 10 fotos, 10 MB cada", { exact: false })).toBeVisible();
  await check(page, "animal-sem-foto");

  expect(await sendLargePhoto(page)).toEqual(["image/jpeg", 4000, 3000]);
  await expect(page.getByLabel("Texto alternativo da foto 1")).toBeVisible();
  await page.getByLabel("Adicionar mais fotos").setInputFiles({
    name: "nuvem.png",
    mimeType: "image/png",
    buffer: Buffer.from("imagem-ficticia"),
  });
  await expect(page.getByLabel("Texto alternativo da foto 2")).toBeVisible();
  await page.getByRole("button", { name: "Tornar capa a foto 2" }).click();
  await expect.poll(() => sent.cover).toEqual({ is_cover: true });
  await page.getByLabel("Texto alternativo da foto 1").fill("Nuvem deitada no tapete");
  const send = page.getByRole("button", { name: "Enviar para análise" });
  await expect(send).toBeDisabled();
  // Sem texto visível: o motivo só chega a quem usa leitor de tela, pela descrição do botão.
  await expect(send).toHaveAccessibleDescription("Salve as mudanças antes de enviar.");
  await check(page, "animal-mudanca-nao-salva");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();
  expect(sent.alt).toEqual({ alt: "Nuvem deitada no tapete" });
  await expect(page.getByText("Dados salvos.")).toBeHidden({ timeout: 10_000 });
  await check(page, "animal-rascunho");
  await page.getByRole("button", { name: "Remover foto 2" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await check(page, "animal-remover-foto");
  await page.getByRole("button", { name: "Cancelar" }).click();

  await page.getByRole("button", { name: "Enviar para análise" }).click();
  await expect(page.getByText("Em análise", { exact: true })).toBeVisible();
  expect(sent.submit).toEqual({ version: "v1" });

  await page.getByRole("link", { name: "Análise", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Análise" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Nuvem/ })).toBeVisible();
  await check(page, "analise");
  await page.getByRole("link", { name: /Nuvem/ }).click();
  await expect(page.getByRole("heading", { name: "Decisão" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Publicar" })).toBeDisabled();
  await check(page, "analise-detalhe");

  await page.getByRole("button", { name: "Devolver" }).click();
  await expect(page.getByText("Erro: escreva o motivo da devolução")).toBeVisible();
  await check(page, "analise-devolver-sem-motivo");
  await page.getByLabel("Motivo da devolução").fill("A foto está escura.");
  await page.getByRole("button", { name: "Devolver" }).click();
  await expect(page.getByText("Animal devolvido", { exact: true })).toBeVisible();
  expect(sent.return).toEqual({ reason: "A foto está escura." });

  await page.getByRole("link", { name: "Animais", exact: true }).click();
  await page.getByRole("table").getByRole("link", { name: "Nuvem" }).click();
  await expect(page.getByText("A foto está escura.", { exact: true })).toBeVisible();
  await shot(page, "animal-devolvido");
  await page.getByRole("button", { name: "Enviar para análise" }).click();
  await expect(page.getByText("Em análise", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Análise", exact: true }).click();
  await page.getByRole("link", { name: /Nuvem/ }).click();
  await page.getByLabel("Conferi os dados e as fotos").check();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Animal publicado", { exact: true })).toBeVisible();
  expect(sent.publish).toEqual({ review_checked: true, version: "v1" });
  await check(page, "analise-publicado");

  await page.getByRole("link", { name: "Animais", exact: true }).click();
  await page.getByLabel("Buscar por nome").fill("zz");
  await expect(page.getByRole("heading", { name: "Nenhum animal encontrado" })).toBeVisible();
  await check(page, "animais-sem-resultado");
  await page.getByLabel("Buscar por nome").fill("nu");
  await page.getByLabel("Espécie").selectOption("dog");
  await expect(page.getByRole("table").getByRole("link", { name: "Nuvem" })).toBeVisible();
  await expect(page.getByText("1 a 1 de 1 animais")).toBeVisible();
  await check(page, "animais");
});

test("US-05: o animal mudou, a análise recarrega e pede nova conferência", async ({ page }) => {
  let current = draft({ publication: "review", photos: [photo("f1", { is_cover: true })] });
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}/a1`]: () => ({ body: { data: current } }),
    [`POST ${base}/a1/publish`]: () => {
      current = { ...current, story: "Texto novo.", version: "v2" };
      return {
        status: 409,
        body: { type: "/problems/animal-changed", title: "Conflito", status: 409 },
      };
    },
  });

  await page.goto("/ong-aurora/analise/a1");
  await page.getByLabel("Conferi os dados e as fotos").check();
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page.getByText("O animal mudou", { exact: true })).toBeVisible();
  await expect(page.getByText("História: Texto novo.")).toBeVisible();
  await expect(page.getByLabel("Conferi os dados e as fotos")).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Publicar" })).toBeDisabled();
  await check(page, "analise-mudou");
});

test("US-05: outra pessoa já decidiu", async ({ page }) => {
  let current = draft({ publication: "review" });
  await mockApi(page, {
    "GET /auth/me": { body: { data: session() } },
    [`GET ${base}/a1`]: () => ({ body: { data: current } }),
    [`POST ${base}/a1/publish`]: () => {
      current = { ...current, publication: "published" };
      return { status: 409, body: { title: "Conflito", status: 409 } };
    },
  });

  await page.goto("/ong-aurora/analise/a1");
  await page.getByLabel("Conferi os dados e as fotos").check();
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page.getByText("Este animal já não está em análise")).toBeVisible();
  await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
  await check(page, "analise-ja-decidido");
});
