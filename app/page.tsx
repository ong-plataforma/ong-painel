"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChevronRight } from "lucide-react";
import { LogoutButton } from "@/components/app-shell";
import { SessionWarning } from "@/components/session-warning";
import { DocumentTitle, ErrorState, PlatformMark } from "@/components/states";
import { Card } from "@/components/ui/card";
import { Loading } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { ongInitials } from "@/lib/ong-initials";
import { homeFor, ROLE_LABEL } from "@/lib/session/permissions";
import { useSession } from "@/lib/session/session";

export default function ChooseOngPage() {
  const router = useRouter();
  const { data, error, mutate } = useSession();
  const only = data?.ongs.length === 1 ? data.ongs[0] : null;

  useEffect(() => {
    if (only) router.replace(homeFor(only.slug, only.role));
  }, [only, router]);

  function content() {
    if (error && !(error instanceof ApiError && error.status === 401)) {
      return <ErrorState title="Não foi possível carregar suas ONGs." onRetry={() => mutate()} />;
    }
    if (!data || only) return <Loading label="Carregando suas ONGs" rows={2} />;
    if (data.ongs.length === 0) {
      return (
        <Card className="justify-items-center px-4 py-12 text-center">
          <h1 className="text-2xl font-semibold">Sua conta não está em nenhuma ONG</h1>
          <p className="text-muted">Peça um convite à coordenação.</p>
          <LogoutButton />
        </Card>
      );
    }
    return (
      <>
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Escolha a ONG</h1>
          <p className="text-muted">Você faz parte destas ONGs. Escolha qual painel abrir.</p>
        </div>
        <ul className="grid gap-3">
          {data.ongs.map((ong) => (
            <li key={ong.slug}>
              <Link
                href={homeFor(ong.slug, ong.role)}
                className="flex items-center gap-4 rounded-box border border-border bg-surface p-4 transition-colors hover:bg-neutral-soft"
              >
                <span
                  aria-hidden="true"
                  className="grid size-10 flex-none place-items-center rounded-md bg-neutral-soft text-sm font-semibold text-muted"
                >
                  {ongInitials(ong.name)}
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="block font-medium break-words text-foreground">{ong.name}</span>
                  <span className="block text-xs text-muted">{ROLE_LABEL[ong.role]}</span>
                </span>
                <ChevronRight aria-hidden="true" size={16} className="flex-none text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <>
      <DocumentTitle title="Escolher ONG" />
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 lg:px-16">
        <PlatformMark compact />
        <LogoutButton />
      </header>
      <main className="mx-auto grid w-full max-w-148 grid-cols-1 gap-6 px-4 py-16 lg:py-28">
        {content()}
        {data && <SessionWarning session={data} />}
      </main>
    </>
  );
}
