import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { SWRConfig } from "swr";
import { describe, expect, it, vi } from "vitest";
import { SessionWarning } from "@/components/session-warning";
import { api, lastActivityAt, setUnauthorizedHandler } from "@/lib/api/client";
import { envelope, sessionSchema } from "@/lib/api/schemas";
import { session } from "./factories";
import { navigation } from "./navigation";
import { renderWithApi } from "./render";
import { csrf, problem, server, url } from "./server";

// 300 segundos é o limiar: o aviso abre na hora.
const ending = session({ expires_in_seconds: 300 });

describe("aviso de sessão", () => {
  it("não aparece longe do prazo", () => {
    renderWithApi(<SessionWarning session={session()} />);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("Continuar renova uma vez, mostrando que está renovando", async () => {
    let calls = 0;
    let release = () => {};
    server.use(
      http.get(url("/auth/me"), async () => {
        calls += 1;
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json({ data: ending });
      }),
    );
    const { user } = renderWithApi(<SessionWarning session={ending} />);
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Faltam 5 minutos.");

    await user.click(screen.getByRole("button", { name: "Continuar" }));
    await user.click(screen.getByRole("button", { name: "Renovando…" }));
    release();

    await screen.findByRole("button", { name: "Continuar" });
    expect(calls).toBe(1);
  });

  it("falha de rede mantém o diálogo e explica", async () => {
    server.use(http.get(url("/auth/me"), () => HttpResponse.error()));
    const { user } = renderWithApi(<SessionWarning session={ending} />);

    await user.click(screen.getByRole("button", { name: "Continuar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível continuar.");
  });

  it("com a sessão já vencida, o 401 leva à entrada", async () => {
    const expired = vi.fn();
    setUnauthorizedHandler(expired);
    server.use(http.get(url("/auth/me"), () => problem(401)));
    const { user } = renderWithApi(<SessionWarning session={ending} />);

    await user.click(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() => expect(expired).toHaveBeenCalled());
  });

  it("Sair encerra a sessão e vai à entrada", async () => {
    server.use(
      csrf,
      http.post(url("/auth/logout"), () => new HttpResponse(null, { status: 204 })),
    );
    const { user } = renderWithApi(<SessionWarning session={ending} />);

    await user.click(screen.getByRole("button", { name: "Sair" }));

    await waitFor(() => expect(navigation.router.replace).toHaveBeenCalledWith("/entrar"));
  });

  it("no fim do prazo apaga o cache e leva à entrada como sessão expirada", async () => {
    const expired = vi.fn();
    setUnauthorizedHandler(expired);
    const cache = new Map<string, object>([["/ongs/ong-aurora/animals", { data: "x" }]]);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(lastActivityAt() + 300_000 - 1);
    render(
      <SWRConfig value={{ provider: () => cache }}>
        <SessionWarning session={ending} />
      </SWRConfig>,
    );
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Falta 1 minuto.");
    expect(expired).not.toHaveBeenCalled();

    vi.setSystemTime(lastActivityAt() + 300_000);

    await waitFor(() => expect(expired).toHaveBeenCalledWith(true), { timeout: 3000 });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(cache.size).toBe(0);
    vi.useRealTimers();
  });

  it("a saída em outra aba apaga o cache e leva à entrada", async () => {
    const ended = vi.fn();
    setUnauthorizedHandler(ended);
    const cache = new Map<string, object>([["/ongs/ong-aurora/animals", { data: "x" }]]);
    render(
      <SWRConfig value={{ provider: () => cache }}>
        <SessionWarning session={session()} />
      </SWRConfig>,
    );
    const otherTab = new BroadcastChannel("session");

    otherTab.postMessage({ loggedOut: true });

    await waitFor(() => expect(ended).toHaveBeenCalledWith(false));
    expect(cache.size).toBe(0);
    otherTab.close();
  });

  it("conta às outras abas a atividade e a saída, e nada além disso", async () => {
    server.use(
      csrf,
      http.get(url("/auth/me"), () => HttpResponse.json({ data: ending })),
      http.post(url("/auth/logout"), () => new HttpResponse(null, { status: 204 })),
    );
    const otherTab = new BroadcastChannel("session");
    const received: unknown[] = [];
    otherTab.onmessage = ({ data }) => received.push(data);
    const { user } = renderWithApi(<SessionWarning session={ending} />);

    await api("/auth/me", envelope(sessionSchema));
    await user.click(screen.getByRole("button", { name: "Sair" }));

    await waitFor(() => expect(received).toContainEqual({ loggedOut: true }));
    expect(received[0]).toEqual({ at: expect.any(Number) });
    expect(received.every((message) => Object.keys(message as object).length === 1)).toBe(true);
    otherTab.close();
  });

  // Daqui em diante o instante da última chamada anda para a frente, e ele fica no módulo.
  it("a atividade em outra aba adia o aviso", async () => {
    renderWithApi(<SessionWarning session={ending} />);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    const otherTab = new BroadcastChannel("session");

    otherTab.postMessage({ at: Date.now() + 60_000 });

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    otherTab.close();
  });

  // Por último: adianta o relógio, e o instante da última chamada fica no módulo.
  it("fecha quando o prazo reinicia", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const later = session({ expires_in_seconds: 900 });
    server.use(http.get(url("/auth/me"), () => HttpResponse.json({ data: later })));
    vi.setSystemTime(lastActivityAt() + 11 * 60_000);
    const { user } = renderWithApi(<SessionWarning session={later} />);

    await user.click(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    vi.useRealTimers();
  });
});
