/**
 * Política de conteúdo do painel. `apiUrl` vazio significa que o navegador fala só com o
 * próprio painel (proxy de `/api` e `/sanctum`, ADR-0012); fotos vêm de `photosOrigin`.
 */
export function buildCsp(apiUrl: string | undefined, photosOrigin?: string): string {
  const api = apiUrl ? new URL(apiUrl).origin : "";
  const photos = photosOrigin ? new URL(photosOrigin).origin : "";
  return [
    `connect-src 'self' ${api}`.trim(),
    `img-src 'self' data: blob: ${[api, photos].filter(Boolean).join(" ")}`.trim(),
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
