import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PRODUCT = "Plataforma de Adoção";

/** Título da aba. */
export function DocumentTitle({ title }: { title: string }) {
  return <title>{`${title} · ${PRODUCT}`}</title>;
}

/** Tela fora da casca de uma ONG (entrar, convite, escolher ONG). */
export function Standalone({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid max-w-100 grid-cols-1 gap-4 px-4 py-6">
      <img src="/logo.svg" alt={PRODUCT} width={220} height={40} />
      {children}
    </main>
  );
}

export function ErrorState({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <Alert tone="danger" title={title}>
      <p>Confira a conexão e tente de novo.</p>
      <Button variant="secondary" onClick={onRetry}>
        Tentar de novo
      </Button>
    </Alert>
  );
}

function Message({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <Card className="justify-items-center px-4 py-12 text-center">
      <DocumentTitle title={title} />
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted">{text}</p>
      <Link href={href} className={buttonVariants({ variant: "secondary" })}>
        Voltar ao início
      </Link>
    </Card>
  );
}

export function NotFoundState({ href = "/" }: { href?: string }) {
  return (
    <Message
      title="Não encontrado"
      text="Este endereço não existe ou não pertence a uma ONG sua."
      href={href}
    />
  );
}

export function ForbiddenState({ href }: { href: string }) {
  return (
    <Message
      title="Seu perfil não permite esta área"
      text="Fale com a coordenação da ONG se precisar de acesso."
      href={href}
    />
  );
}
