"use client";

import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import type { z } from "zod";
import { api } from "./client";
import { page } from "./schemas";

/** Um recurso da API, validado pelo esquema. */
export function useApi<T>(path: string, schema: z.ZodType<T>) {
  return useSWR(path, (key: string) => api(key, schema));
}

/** Lista paginada por cursor. `path` pode já ter filtros na query. */
export function useList<T>(path: string, item: z.ZodType<T>) {
  const schema = page(item);
  const swr = useSWRInfinite(
    (index, previous: z.infer<typeof schema> | null) => {
      if (previous && !previous.next_cursor) return null;
      if (!previous) return path;
      const separator = path.includes("?") ? "&" : "?";
      return `${path}${separator}cursor=${encodeURIComponent(previous.next_cursor!)}`;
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
