import { z } from "zod";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const problemSchema = z.object({
  type: z.string().optional(),
  title: z.string().optional(),
  detail: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
});

/** Erro da API (RFC 9457). `status` 0 é falha de rede ou resposta fora do contrato. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: string,
    readonly errors: Record<string, string[]> = {},
    /** Distingue dois erros com o mesmo status, ex.: `/problems/animal-changed`. */
    readonly type?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

let unauthorizedHandler: ((expired: boolean) => void) | null = null;
let hadSession = false;
let lastActivity = Date.now();

/** Quando saiu a última chamada que a API aceitou: cada uma reinicia o prazo da sessão. */
export function lastActivityAt(): number {
  return lastActivity;
}

// Entre abas passam só o instante da última chamada e o aviso de saída: nada pessoal.
type TabMessage = { at: number } | { loggedOut: true };
let tabs: BroadcastChannel | null = null;
const logoutListeners = new Set<() => void>();

function channel(): BroadcastChannel | null {
  // O Node também tem BroadcastChannel; no servidor ele não deve nascer.
  if (tabs || typeof window === "undefined" || !("BroadcastChannel" in window)) return tabs;
  tabs = new BroadcastChannel("session");
  tabs.onmessage = ({ data }: MessageEvent<Partial<{ at: number; loggedOut: boolean }>>) => {
    if (typeof data?.at === "number") lastActivity = Math.max(lastActivity, data.at);
    if (data?.loggedOut === true) logoutListeners.forEach((listener) => listener());
  };
  return tabs;
}

function tellTabs(message: TabMessage): void {
  channel()?.postMessage(message);
}

export function announceLogout(): void {
  tellTabs({ loggedOut: true });
}

export function onLogoutElsewhere(listener: () => void): () => void {
  channel();
  logoutListeners.add(listener);
  return () => logoutListeners.delete(listener);
}

/** Leva à entrada; `expired` mostra que a sessão venceu. */
export function endSession(expired: boolean): void {
  unauthorizedHandler?.(expired);
}

export function setUnauthorizedHandler(handler: ((expired: boolean) => void) | null): void {
  unauthorizedHandler = handler;
}

export function forgetSession(): void {
  hadSession = false;
}

function xsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, credentials: "include", referrerPolicy: "same-origin" });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor.");
  }
}

export async function refreshCsrf(): Promise<void> {
  await send(`${API_URL}/sanctum/csrf-cookie`, { headers: { Accept: "application/json" } });
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: Record<string, unknown> | FormData;
};

async function request(path: string, { method = "GET", body }: Options): Promise<Response> {
  const write = method !== "GET";
  if (write && !xsrfToken()) await refreshCsrf();

  const attempt = () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = xsrfToken();
    if (write && token) headers["X-XSRF-TOKEN"] = token;
    if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";

    return send(`${API_URL}/api/v1${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body && JSON.stringify(body),
    });
  };

  const sentAt = Date.now();
  let response = await attempt();
  // 419: o token CSRF venceu e nada foi gravado, então repetir uma vez é seguro.
  if (response.status === 419) {
    await refreshCsrf();
    response = await attempt();
  }
  if (response.status !== 401 && response.status !== 419) {
    lastActivity = sentAt;
    tellTabs({ at: sentAt });
  }
  return response;
}

async function fail(response: Response): Promise<never> {
  const problem = problemSchema.safeParse(await response.json().catch(() => null));
  const { type, title, detail, errors } = problem.success ? problem.data : {};

  if (response.status === 401 || response.status === 419) unauthorizedHandler?.(hadSession);

  const message = title ?? "Algo falhou. Tente de novo.";
  throw new ApiError(response.status, message, detail, errors, type);
}

const UNEXPECTED = "O servidor respondeu de um jeito inesperado.";

/** 409 de quem decidiu sobre uma versão do animal que já mudou. */
export function isAnimalChanged(error: unknown): boolean {
  return error instanceof ApiError && error.type === "/problems/animal-changed";
}

/** Chamada à API com o corpo da resposta validado pelo esquema. */
export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  options: Options = {},
): Promise<T> {
  const response = await request(path, options);
  if (!response.ok) return fail(response);

  const parsed = schema.safeParse(await response.json().catch(() => null));
  // Sem registrar o conteúdo: a resposta pode ter dado pessoal.
  if (!parsed.success) throw new ApiError(0, UNEXPECTED);

  hadSession = true;
  return parsed.data;
}

/** Chamada sem corpo na resposta (204). */
export async function apiVoid(path: string, options: Options): Promise<void> {
  const response = await request(path, options);
  if (!response.ok) await fail(response);
}

/** Download: o arquivo e o nome que a API deu (`Content-Disposition`), se der. */
export async function apiFile(
  path: string,
  contentType: string,
  options: Options,
): Promise<{ blob: Blob; filename: string | undefined }> {
  const response = await request(path, options);
  if (!response.ok) return fail(response);
  // O conteúdo é do titular e não é lido aqui; o tipo tem de ser o que foi pedido.
  if (!response.headers.get("Content-Type")?.startsWith(contentType)) {
    throw new ApiError(0, UNEXPECTED);
  }

  hadSession = true;
  const filename = response.headers.get("Content-Disposition")?.match(/filename="?([^";]+)/)?.[1];
  return { blob: await response.blob(), filename };
}
