"use client";

import { useState } from "react";
import useSWR, { type SWRConfiguration } from "swr";
import useSWRInfinite from "swr/infinite";
import type { z } from "zod";
import { api } from "./client";
import { page } from "./schemas";

/** Um recurso da API, validado pelo esquema. */
export function useApi<T>(path: string, schema: z.ZodType<T>, config?: SWRConfiguration<T>) {
  return useSWR(path, (key: string) => api(key, schema), config);
}

function withCursor(path: string, cursor: string) {
  return `${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`;
}

/** Itens por página, fixo na API. */
export const PAGE_SIZE = 24;

/** Resposta guardada com o filtro e a chave de onde veio. */
type Loaded<T> = { path: string; key: string; body: T };

/**
 * Uma página por vez. A API só sabe avançar, então os cursores já usados ficam
 * numa pilha para o "Anterior". Mudar `path` (outro filtro) volta à primeira.
 *
 * `data` é a página que a tela mostra (com o mesmo filtro, a anterior fica até a
 * nova chegar). `settled` diz se `data` é a página da chave atual: só então o
 * resumo e o "Próxima" valem. Erro ou carregamento zeram o "Próxima".
 */
export function useCursorPages<T extends { data: unknown[]; next_cursor: string | null }>(
  path: string,
  schema: z.ZodType<T>,
) {
  const [state, setState] = useState({ path, stack: [] as string[] });
  if (state.path !== path) setState({ path, stack: [] });
  const stack = state.path === path ? state.stack : [];
  const cursor = stack.at(-1);
  const key = cursor ? withCursor(path, cursor) : path;
  // O SWR com keepPreviousData devolve o dado anterior enquanto a chave nova carrega
  // ou falha. Por isso cada resposta leva o filtro e a chave: quem não bate, não vale.
  const swr = useSWR<Loaded<T>>(
    key,
    (k: string) => api(k, schema).then((body) => ({ path, key: k, body })),
    { keepPreviousData: true },
  );
  const last = swr.data;
  const data = last && last.path === path ? last.body : undefined;
  const settled = last && last.key === key && !swr.error ? last.body : undefined;
  const next = settled?.next_cursor;

  return {
    data,
    settled: settled !== undefined,
    error: swr.error as unknown,
    loading: swr.isLoading,
    reload: () => swr.mutate(),
    offset: stack.length * PAGE_SIZE,
    previous: stack.length ? () => setState({ path, stack: stack.slice(0, -1) }) : undefined,
    next: next ? () => setState({ path, stack: [...stack, next] }) : undefined,
  };
}

/** Lista paginada por cursor. `path` pode já ter filtros na query. */
export function useList<T>(path: string, item: z.ZodType<T>) {
  const schema = page(item);
  const swr = useSWRInfinite(
    (index, previous: z.infer<typeof schema> | null) => {
      if (previous && !previous.next_cursor) return null;
      if (!previous) return path;
      return withCursor(path, previous.next_cursor!);
    },
    (key: string) => api(key, schema),
    // Revalida tudo o que está na tela: uma ação pode mudar item de qualquer página.
    { revalidateAll: true },
  );

  return {
    items: swr.data?.flatMap((p) => p.data),
    error: swr.error as unknown,
    hasMore: Boolean(swr.data?.at(-1)?.next_cursor),
    loadingMore: swr.isValidating && swr.size > (swr.data?.length ?? 0),
    loadMore: () => swr.setSize(swr.size + 1),
    reload: () => swr.mutate(),
  };
}
