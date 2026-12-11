"use client";

import {
  ClipboardCheck,
  Heart,
  LogOut,
  Menu as MenuIcon,
  PawPrint,
  RefreshCw,
  Shield,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { Megaphone, Palette, QrCode } from "@/components/icons";
import { OngMark } from "@/components/ong-mark";
import { SessionWarning } from "@/components/session-warning";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Membership, Session } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { brandStyle } from "@/lib/contraste";
import { CONTENT_ID } from "@/lib/focus";
import { menuFor, ROLE_LABEL, sectionFor } from "@/lib/session/permissions";
import { useAuthActions } from "@/lib/session/session";

const ICONS: Record<string, LucideIcon> = {
  animais: PawPrint,
  analise: ClipboardCheck,
  interessados: Heart,
  "interessados/titular": Shield,
  pessoas: Users,
  marca: Palette,
  pix: QrCode,
  campanhas: Megaphone,
};

/** Largura a partir da qual o menu fica fixo ao lado (o `lg` do Tailwind). */
const DESKTOP = "(min-width: 64rem)";

function OngName({ ong }: { ong: Membership }) {
  return (
    <>
      <OngMark color={ong.color} logoUrl={ong.logo_url} className="size-6" />
      <strong className="min-w-0 text-sm font-medium break-words">{ong.name}</strong>
    </>
  );
}

/** Seções do perfil e, no rodapé, quem está logado. Vale para o menu fixo e a gaveta. */
function Menu({
  session,
  ong,
  onNavigate,
}: {
  session: Session;
  ong: Membership;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const current = sectionFor(pathname.slice(ong.slug.length + 2))?.path;

  return (
    <>
      <nav aria-label="Seções" className="grid gap-1">
        {menuFor(ong.role).map((section) => {
          const Icon = ICONS[section.path];
          const active = section.path === current;
          return (
            <Link
              key={section.path}
              href={`/${ong.slug}/${section.path}`}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 hover:bg-neutral-soft",
                active && "bg-accent-soft font-medium text-accent-text hover:bg-accent-soft",
              )}
            >
              <Icon aria-hidden="true" size={16} className="flex-none" />
              {section.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto grid justify-items-start gap-1 px-3 pt-4">
        <div className="grid min-w-0 gap-1 break-words">
          <div className="text-sm font-medium">{session.name}</div>
          <div className="text-xs text-muted">{ROLE_LABEL[ong.role]}</div>
        </div>
        {session.ongs.length > 1 && (
          <Link href="/" className={buttonVariants({ variant: "ghost" })}>
            <RefreshCw aria-hidden="true" size={16} />
            Trocar de ONG
          </Link>
        )}
        <LogoutButton />
      </div>
    </>
  );
}

/** Abaixo de `lg`: barra com três riscos que abre o menu numa gaveta. */
function Drawer({ session, ong }: { session: Session; ong: Membership }) {
  const [open, setOpen] = useState(false);

  // Aberta e escondida pelo CSS, a gaveta travaria a página: fecha ao alargar.
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia?.(DESKTOP);
    const close = () => query?.matches && setOpen(false);
    query?.addEventListener("change", close);
    return () => query?.removeEventListener("change", close);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2 lg:hidden">
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label="Abrir menu"
            className="grid size-11 flex-none place-items-center rounded-lg bg-neutral-soft"
          >
            <MenuIcon aria-hidden="true" size={20} />
          </button>
        </Dialog.Trigger>
        <OngName ong={ong} />
      </header>
      <Dialog.Portal>
        <Dialog.Overlay
          data-drawer-overlay=""
          className="fixed inset-0 z-30 bg-overlay/83 lg:hidden"
        />
        {/* O portal sai da subárvore .ong-brand: a gaveta recebe a cor da ONG de novo. */}
        <Dialog.Content
          aria-describedby={undefined}
          data-drawer=""
          style={brandStyle(ong.color)}
          className="ong-brand fixed inset-y-0 left-0 z-30 w-[min(18.5rem,calc(100vw-4.25rem))] lg:hidden"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-full flex-col gap-1 overflow-y-auto border-r border-border bg-surface p-4">
            <div className="flex items-center gap-2 px-3 pb-3">
              <OngName ong={ong} />
            </div>
            <Menu session={session} ong={ong} onNavigate={() => setOpen(false)} />
          </div>
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              aria-label="Fechar menu"
              className="absolute top-3 left-full ml-3 size-11 bg-neutral-soft px-0 text-foreground"
            >
              <X aria-hidden="true" size={16} strokeWidth={3} />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function LogoutButton({
  className,
  variant = "ghost",
}: {
  className?: string;
  variant?: "ghost" | "outline" | "secondary";
}) {
  const router = useRouter();
  const { logout } = useAuthActions();
  const [failed, setFailed] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        className={className}
        onClick={() =>
          logout()
            .then(() => router.replace("/entrar"))
            .catch(() => setFailed(true))
        }
      >
        <LogOut aria-hidden="true" size={16} />
        Sair
      </Button>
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
  return (
    <div style={brandStyle(ong.color)} className="ong-brand min-h-dvh">
      <a
        href={`#${CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-box focus:border focus:border-border-strong focus:bg-surface focus:px-4 focus:py-3"
      >
        Ir para o conteúdo
      </a>
      <SessionWarning session={session} color={ong.color} />
      <Drawer session={session} ong={ong} />
      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        {/* A borda e o fundo acompanham a página; o menu fica preso à janela. */}
        <div className="hidden border-r border-border bg-surface lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-1 overflow-y-auto p-4">
            <header className="flex items-center gap-2 px-3 pb-3">
              <OngName ong={ong} />
            </header>
            <Menu session={session} ong={ong} />
          </div>
        </div>
        <main
          id={CONTENT_ID}
          tabIndex={-1}
          className="grid w-full max-w-296 min-w-0 grid-cols-1 content-start gap-6 p-4 md:p-6 lg:p-16"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
