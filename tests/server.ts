import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const API = "http://localhost:8000";

export const server = setupServer();

export const url = (path: string) => `${API}/api/v1${path}`;

export const csrf = http.get(`${API}/sanctum/csrf-cookie`, () => {
  document.cookie = "XSRF-TOKEN=token%3Dde-teste";
  return new HttpResponse(null, { status: 204 });
});

export const problem = (status: number, extra: Record<string, unknown> = {}) =>
  HttpResponse.json(
    { title: "Erro", status, ...extra },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
