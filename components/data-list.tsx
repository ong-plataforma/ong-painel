import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/skeleton";
import type { useList } from "@/lib/api/list";

/** O que mostrar enquanto um recurso não chegou: carregando ou erro. */
export function Pending({
  error,
  loadingLabel,
  errorTitle,
  onRetry,
}: {
  error: unknown;
  loadingLabel: string;
  errorTitle: string;
  onRetry: () => unknown;
}) {
  return error ? (
    <ErrorState title={errorTitle} onRetry={onRetry} />
  ) : (
    <Loading label={loadingLabel} />
  );
}

/** Lista paginada com os estados carregando, erro, vazio e "Carregar mais". */
export function DataList<T extends { id: string }>({
  list,
  loadingLabel,
  errorTitle,
  empty,
  children,
}: {
  list: ReturnType<typeof useList<T>>;
  loadingLabel: string;
  errorTitle: string;
  empty: React.ReactNode;
  children: (item: T) => React.ReactNode;
}) {
  if (list.error && !list.items) return <ErrorState title={errorTitle} onRetry={list.reload} />;
  if (!list.items) return <Loading label={loadingLabel} />;
  if (list.items.length === 0) return empty;

  return (
    <>
      {Boolean(list.error) && <ErrorState title={errorTitle} onRetry={list.reload} />}
      <ul className="grid grid-cols-1 gap-2">
        {list.items.map((item) => (
          <li key={item.id}>{children(item)}</li>
        ))}
      </ul>
      {list.hasMore && (
        <Button
          variant="secondary"
          className="justify-self-start"
          loading={list.loadingMore && "Carregando…"}
          onClick={list.loadMore}
        >
          Carregar mais
        </Button>
      )}
    </>
  );
}
