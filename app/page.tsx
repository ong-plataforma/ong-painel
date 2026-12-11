"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogoutButton } from "@/components/app-shell";
import { OngMark } from "@/components/ong-mark";
import { SessionWarning } from "@/components/session-warning";
import { DocumentTitle, ErrorState, Standalone } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loading } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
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
        <h1 className="text-2xl font-semibold">Qual ONG você vai acessar?</h1>
        <ul className="grid gap-2">
          {data.ongs.map((ong) => (
            <li
              key={ong.slug}
              className="flex flex-wrap items-center gap-3 rounded-box border border-border bg-surface px-4 py-3"
            >
              <OngMark name={ong.name} color={ong.color} logoUrl={ong.logo_url} />
              <div className="min-w-0 flex-1 break-words">
                <strong>{ong.name}</strong>
                <div className="text-sm text-muted">{ROLE_LABEL[ong.role]}</div>
              </div>
              <Link
                href={homeFor(ong.slug, ong.role)}
                className={buttonVariants({ variant: "secondary" })}
              >
                Acessar<span className="sr-only"> {ong.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <LogoutButton className="justify-self-start text-sm" />
      </>
    );
  }

  return (
    <Standalone>
      <DocumentTitle title="Escolher ONG" />
      {content()}
      {data && <SessionWarning session={data} />}
    </Standalone>
  );
}
