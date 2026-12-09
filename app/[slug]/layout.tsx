"use client";

import { useParams, usePathname } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ErrorState, ForbiddenState, NotFoundState, Standalone } from "@/components/states";
import { Loading } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { OngProvider } from "@/lib/session/ong";
import { canOpen, homeFor } from "@/lib/session/permissions";
import { useSession } from "@/lib/session/session";

export default function OngLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const pathname = usePathname();
  const { data, error, mutate } = useSession();

  if (error && !(error instanceof ApiError && error.status === 401)) {
    return (
      <Standalone>
        <ErrorState title="Não foi possível carregar o painel." onRetry={() => mutate()} />
      </Standalone>
    );
  }
  if (!data || error) {
    return (
      <Standalone>
        <Loading label="Carregando o painel" />
      </Standalone>
    );
  }

  const ong = data.ongs.find((item) => item.slug === slug);
  // Sem vínculo é igual a não existir: não confirma que a ONG existe.
  if (!ong) {
    return (
      <Standalone>
        <NotFoundState />
      </Standalone>
    );
  }

  const path = pathname.slice(slug.length + 2);

  return (
    <AppShell session={data} ong={ong}>
      {canOpen(ong.perfil, path) ? (
        <OngProvider value={ong}>{children}</OngProvider>
      ) : (
        <ForbiddenState href={homeFor(ong.slug, ong.perfil)} />
      )}
    </AppShell>
  );
}
