"use client";

import useSWR, { useSWRConfig } from "swr";
import { api, apiVoid, forgetSession, refreshCsrf } from "@/lib/api/client";
import { envelope, sessaoSchema, type Sessao } from "@/lib/api/schemas";

const KEY = "/auth/me";

export function useSession() {
  return useSWR(KEY, (path: string) => api(path, envelope(sessaoSchema)));
}

/** Entrar e sair apagam todo o cache: nada de uma conta aparece na outra. */
export function useAuthActions() {
  const { cache, mutate } = useSWRConfig();
  // `mutate` com filtro ignora as chaves das listas paginadas; apagar direto alcança todas.
  const clear = () => [...cache.keys()].forEach((key) => cache.delete(key));

  return {
    async login(email: string, password: string): Promise<Sessao> {
      await refreshCsrf();
      const session = await api("/auth/login", envelope(sessaoSchema), {
        method: "POST",
        body: { email, password },
      });
      clear();
      await mutate(KEY, session, { revalidate: false });
      return session;
    },
    async logout(): Promise<void> {
      forgetSession();
      await apiVoid("/auth/logout", { method: "POST" });
      clear();
    },
  };
}
