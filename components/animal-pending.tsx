import Link from "next/link";
import { DocumentTitle, ErrorState } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Loading } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";

/** Enquanto o animal não chegou: carregando, erro ou não encontrado. */
export function AnimalPending({
  error,
  back,
  onRetry,
}: {
  error: unknown;
  back: { href: string; label: string };
  onRetry: () => unknown;
}) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <>
        <DocumentTitle title="Animal não encontrado" />
        <Alert tone="danger" title="Animal não encontrado.">
          <p>Ele pode ter sido apagado.</p>
          <Link href={back.href} className={buttonVariants({ variant: "secondary" })}>
            {back.label}
          </Link>
        </Alert>
      </>
    );
  }
  return (
    <>
      <DocumentTitle title="Animal" />
      {error ? (
        <ErrorState title="Não foi possível carregar o animal." onRetry={onRetry} />
      ) : (
        <Loading label="Carregando o animal" />
      )}
    </>
  );
}
