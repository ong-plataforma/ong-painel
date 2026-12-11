"use client";

import useSWR, { useSWRConfig } from "swr";
import {
  announceLogout,
  api,
  apiVoid,
  endSession,
  forgetSession,
  refreshCsrf,
} from "@/lib/api/client";
import { envelope, sessionSchema, type Session } from "@/lib/api/schemas";

const KEY = "/auth/me";

export function useSession() {
  return useSWR(KEY, (path: string) => api(path, envelope(sessionSchema)));
}

/** Entrar e sair apagam todo o cache: nada de uma conta aparece na outra. */
export function useAuthActions() {
  const { cache, mutate } = useSWRConfig();
  // `mutate` com filtro ignora as chaves das listas paginadas; apagar direto alcança todas.
  const clear = () => [...cache.keys()].forEach((key) => cache.delete(key));

  return {
    /** Esquece o que está em cache (a sessão incluída): a próxima tela busca de novo. */
    reset: clear,
    /** Fim sem passar pela API (prazo vencido ou saída em outra aba): apaga os dados e sai. */
    end(expired: boolean): void {
      clear();
      forgetSession();
      endSession(expired);
    },
    /** Qualquer chamada autenticada reinicia o prazo; `auth/me` é a do "Continuar". */
    async renew(): Promise<void> {
      // Fora do `useSWR`: uma falha de rede aqui não pode trocar a tela por um erro.
      const session = await api(KEY, envelope(sessionSchema));
      await mutate(KEY, session, { revalidate: false });
    },
    async login(email: string, password: string): Promise<Session> {
      await refreshCsrf();
      const session = await api("/auth/login", envelope(sessionSchema), {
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
      announceLogout();
    },
  };
}
