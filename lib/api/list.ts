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

/**
 * Uma página por vez. A API só sabe avançar, então os cursores já usados ficam
 * numa pilha para o "Anterior". Mudar `path` (outro filtro) volta à primeira.
 */
export function useCursorPages<T extends { next_cursor: string | null }>(
  path: string,
  schema: z.ZodType<T>,
) {
  const [state, setState] = useState({ path, stack: [] as string[] });
  if (state.path !== path) setState({ path, stack: [] });
  const stack = state.path === path ? state.stack : [];
  const cursor = stack.at(-1);
  // A página atual fica na tela até a outra chegar: o foco não some do botão.
  const swr = useApi(cursor ? withCursor(path, cursor) : path, schema, { keepPreviousData: true });
  const next = swr.isLoading ? null : swr.data?.next_cursor;

  return {
    data: swr.data,
    error: swr.error as unknown,
    loading: swr.isLoading,
    reload: () => swr.mutate(),
    offset: stack.length * PAGE_SIZE,
    previous: stack.length ? () => setState({ path, stack: stack.slice(0, -1) }) : undefined,
    next: next ? () => setState({ path, stack: [...stack, next] }) : undefined,
  };
}

/** Procura um item em todas as páginas. `null`: não existe. */
export async function findInList<T extends { id: string }>(
  path: string,
  item: z.ZodType<T>,
  id: string,
): Promise<T | null> {
  const schema = page(item);
  let cursor: string | null = null;
  do {
    const result: z.infer<typeof schema> = await api(
      cursor ? withCursor(path, cursor) : path,
      schema,
    );
    const found = result.data.find((entry) => entry.id === id);
    if (found) return found;
    cursor = result.next_cursor;
  } while (cursor);
  return null;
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
