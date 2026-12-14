import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { api, ApiError, apiVoid, lastActivityAt, setUnauthorizedHandler } from "@/lib/api/client";
import { envelope } from "@/lib/api/schemas";
import { csrf, problem, server, url } from "./server";

const nameSchema = envelope(z.object({ name: z.string() }));

describe("cliente da API", () => {
  it("usa referrerPolicy same-origin para o Sanctum reconhecer o painel em GET no mesmo domínio", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    server.use(http.get(url("/x"), () => HttpResponse.json({ data: { name: "a" } })));
    await api("/x", nameSchema);
    const init = spy.mock.calls.find(([u]) => String(u).includes("/api/v1/x"))?.[1];
    expect(init?.referrerPolicy).toBe("same-origin");
    spy.mockRestore();
  });

  it("busca o cookie CSRF e envia o token decodificado nas escritas", async () => {
    let header: string | null = null;
    server.use(
      csrf,
      http.post(url("/x"), ({ request }) => {
        header = request.headers.get("X-XSRF-TOKEN");
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await apiVoid("/x", { method: "POST" });

    expect(header).toBe("token=de-teste");
  });

  it("repete uma única vez no 419", async () => {
    let calls = 0;
    server.use(
      csrf,
      http.post(url("/x"), () => {
        calls += 1;
        return problem(419);
      }),
    );

    await expect(apiVoid("/x", { method: "POST" })).rejects.toMatchObject({ status: 419 });
    expect(calls).toBe(2);
  });

  it("não repete escrita que falhou no servidor", async () => {
    let calls = 0;
    server.use(
      csrf,
      http.post(url("/x"), () => {
        calls += 1;
        return problem(500);
      }),
    );

    await expect(apiVoid("/x", { method: "POST" })).rejects.toBeInstanceOf(ApiError);
    expect(calls).toBe(1);
  });

  it("entrega os erros por campo do 422", async () => {
    server.use(http.get(url("/x"), () => problem(422, { errors: { name: ["Informe o nome."] } })));

    const error = await api("/x", nameSchema).catch((e: ApiError) => e);

    expect((error as ApiError).fieldError("name")).toBe("Informe o nome.");
  });

  it("avisa que a sessão expirou só depois de já ter havido uma", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    server.use(http.get(url("/x"), () => problem(401)));

    await api("/x", nameSchema).catch(() => {});
    server.use(http.get(url("/y"), () => HttpResponse.json({ data: { name: "ok" } })));
    await api("/y", nameSchema);
    await api("/x", nameSchema).catch(() => {});

    expect(handler.mock.calls).toEqual([[false], [true]]);
  });

  it.each([401, 419])("o %s não conta como atividade da sessão", async (status) => {
    server.use(
      csrf,
      http.get(url("/x"), () => problem(status)),
    );
    const before = lastActivityAt();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(before + 60_000);

    await api("/x", nameSchema).catch(() => {});

    expect(lastActivityAt()).toBe(before);
    vi.useRealTimers();
  });

  it("recusa resposta fora do contrato sem vazar o conteúdo", async () => {
    server.use(http.get(url("/x"), () => HttpResponse.json({ data: { name: 41999990000 } })));

    const error = await api("/x", nameSchema).catch((e: ApiError) => e);

    expect((error as ApiError).status).toBe(0);
    expect(String((error as ApiError).message)).not.toContain("41999990000");
  });

  it("trata falha de rede", async () => {
    server.use(http.get(url("/x"), () => HttpResponse.error()));

    await expect(api("/x", nameSchema)).rejects.toMatchObject({ status: 0 });
  });
});
