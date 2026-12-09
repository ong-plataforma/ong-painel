/** Só caminho interno, para o retorno depois do login não virar redirecionamento aberto. */
export function safeReturnPath(path: string | null): string {
  return path && /^\/(?![/\\])/.test(path) && !path.startsWith("/entrar") ? path : "/";
}

export function loginUrl(from: string, expired: boolean): string {
  const params = new URLSearchParams();
  if (safeReturnPath(from) !== "/") params.set("voltar", from);
  if (expired) params.set("expirou", "1");
  const query = params.toString();
  return query ? `/entrar?${query}` : "/entrar";
}
