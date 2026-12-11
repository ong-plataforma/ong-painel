import { House, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PRODUCT = "Plataforma de Adoção";

/** Título da aba. */
export function DocumentTitle({ title }: { title: string }) {
  return <title>{`${title} · ${PRODUCT}`}</title>;
}

export function PlatformMark({ compact }: { compact?: boolean }) {
  return (
    <div className={compact ? "flex items-center gap-2" : "flex items-center gap-3"}>
      <span
        aria-hidden="true"
        className={
          compact
            ? "grid size-6 flex-none place-items-center rounded-md bg-accent text-accent-foreground"
            : "grid size-10 flex-none place-items-center rounded-box bg-accent text-accent-foreground"
        }
      >
        <svg
          viewBox="0 0 48 48"
          className={compact ? "size-4 fill-current" : "size-7 fill-current"}
        >
          <circle cx="13" cy="21" r="4" />
          <circle cx="19.5" cy="13" r="4" />
          <circle cx="28.5" cy="13" r="4" />
          <circle cx="35" cy="21" r="4" />
          <path d="M24 21c5.8 0 11 6.4 11 11 0 3.3-2.6 4.6-5.2 4.6-2.2 0-3.7-1.1-5.8-1.1s-3.6 1.1-5.8 1.1C15.6 36.6 13 35.3 13 32c0-4.6 5.2-11 11-11z" />
        </svg>
      </span>
      <span
        className={
          compact ? "text-sm font-medium text-foreground" : "text-lg font-semibold text-foreground"
        }
      >
        {compact ? "Plataforma de adoção" : PRODUCT}
      </span>
    </div>
  );
}

/** Tela fora da casca de uma ONG (escolher ONG). */
export function Standalone({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid max-w-100 grid-cols-1 gap-4 px-4 py-6">
      <PlatformMark />
      {children}
    </main>
  );
}

/** Telas sem sessão (entrar, convite, senha): marca e título dentro do cartão centrado. */
export function SignedOut({ brand, children }: { brand?: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh grid-cols-1 place-content-center justify-items-center px-4 py-6">
      <Card className="w-full max-w-100 gap-4 p-6">
        {brand ? (
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-6 flex-none place-items-center rounded-md bg-accent text-xs font-semibold text-accent-foreground"
            >
              {brand
                .replace(/^ONG\s+/i, "")
                .charAt(0)
                .toUpperCase()}
            </span>
            <span className="min-w-0 truncate text-sm font-medium text-foreground">{brand}</span>
          </div>
        ) : (
          <PlatformMark compact />
        )}
        {children}
      </Card>
    </main>
  );
}

export function ErrorState({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="grid grid-cols-1 gap-6">
      <Alert tone="danger" title={title}>
        <p>Verifique a conexão e tente de novo.</p>
      </Alert>
      <Button block onClick={onRetry}>
        <RefreshCw aria-hidden="true" size={16} />
        Tentar de novo
      </Button>
    </div>
  );
}

function Message({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <Card className="justify-items-center px-4 py-12 text-center">
      <DocumentTitle title={title} />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-muted">{text}</p>
      <Link href={href} className={buttonVariants({ variant: "secondary" })}>
        <House aria-hidden="true" size={16} />
        Voltar ao início
      </Link>
    </Card>
  );
}

export function NotFoundState({ href = "/" }: { href?: string }) {
  return (
    <Message title="Não encontrado" text="Esta página não existe ou saiu do ar." href={href} />
  );
}

export function ForbiddenState({ href }: { href: string }) {
  return <Message title="Acesso negado" text="Seu perfil não permite esta ação." href={href} />;
}
