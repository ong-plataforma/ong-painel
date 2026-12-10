"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { OngMark } from "@/components/ong-mark";
import type { Membership, Session } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { brandStyle } from "@/lib/contraste";
import { CONTENT_ID } from "@/lib/focus";
import { menuFor, ROLE_LABEL } from "@/lib/session/permissions";
import { useAuthActions } from "@/lib/session/session";

function Menu({ ong, label }: { ong: Membership; label: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label}>
      {menuFor(ong.role).map((section) => {
        const href = `/${ong.slug}/${section.path}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={section.path}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "block min-h-11 rounded-box border-l-4 border-transparent p-3 py-2.5 transition-colors duration-150 hover:bg-neutral-soft",
              active &&
                "border-accent-border bg-accent-soft font-semibold text-accent-text hover:bg-accent-soft",
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const { logout } = useAuthActions();
  const [failed, setFailed] = useState(false);

  return (
    <>
      <button
        type="button"
        className={cn("min-h-11 underline", className)}
        onClick={() =>
          logout()
            .then(() => router.replace("/entrar"))
            .catch(() => setFailed(true))
        }
      >
        Sair
      </button>
      {failed && (
        <span role="alert" className="text-danger">
          Não foi possível sair. Tente de novo.
        </span>
      )}
    </>
  );
}

export function AppShell({
  session,
  ong,
  children,
}: {
  session: Session;
  ong: Membership;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div style={brandStyle(ong.color)} className="ong-brand min-h-dvh">
      <a
        href={`#${CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-box focus:border focus:border-border-strong focus:bg-surface focus:px-4 focus:py-3"
      >
        Ir para o conteúdo
      </a>
      <header className="flex flex-wrap items-center gap-3 border-t-4 border-b border-t-accent border-b-border bg-surface px-4 py-2">
        <OngMark name={ong.name} color={ong.color} logoUrl={ong.logo_url} />
        <div className="min-w-0">
          <strong className="break-words">{ong.name}</strong>
          {session.ongs.length > 1 && (
            <div className="text-sm">
              <Link href="/" className="inline-block py-0.5 underline">
                Trocar de ONG
              </Link>
            </div>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center gap-x-2 text-sm md:ml-auto md:w-auto">
          <strong>{session.name}</strong>
          <span className="text-muted">· {ROLE_LABEL[ong.role]}</span>
          <LogoutButton />
        </div>
      </header>
      {/* A `key` fecha o menu do celular depois de navegar. */}
      <details key={pathname} className="border-b border-border bg-surface px-4 py-1 md:hidden">
        <summary className="flex min-h-11 items-center font-semibold">Menu</summary>
        <Menu ong={ong} label="Seções" />
      </details>
      <div className="mx-auto grid max-w-316 grid-cols-1 md:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="hidden border-r border-border px-3 py-4 md:block">
          <Menu ong={ong} label="Seções" />
        </div>
        <main
          id={CONTENT_ID}
          tabIndex={-1}
          className="grid min-w-0 grid-cols-1 content-start gap-4 p-4 md:p-6"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
