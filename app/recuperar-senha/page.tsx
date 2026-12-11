"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DocumentTitle, SignedOut } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAction } from "@/lib/action";
import { apiVoid } from "@/lib/api/client";

const INVALID = "Erro: informe um e-mail válido.";

function BackToLogin() {
  return (
    <Link
      href="/entrar"
      className="inline-flex min-h-11 items-center justify-self-start text-sm font-medium text-accent-text underline"
    >
      Voltar para Entrar
    </Link>
  );
}

/** P-T13. A resposta é a mesma com ou sem conta, para não revelar quem tem cadastro. */
export default function ForgotPasswordPage() {
  const action = useAction();
  const [sent, setSent] = useState(false);
  const [invalid, setInvalid] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email")).trim();
    const bad = !/^\S+@\S+\.\S+$/.test(email);
    setInvalid(bad);
    if (bad) {
      form.querySelector<HTMLInputElement>("[name=email]")?.focus();
      return;
    }
    await action.run(async () => {
      await apiVoid("/auth/password/forgot", { method: "POST", body: { email } });
      setSent(true);
    });
  }

  if (sent) {
    return (
      <SignedOut>
        <DocumentTitle title="Confira seu e-mail" />
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Confira seu e-mail</h1>
          <p className="text-sm text-muted">
            O link vale por tempo limitado e só pode ser usado uma vez.
          </p>
        </div>
        <Alert tone="success" title="Pedido recebido">
          <p>Se houver uma conta com esse e-mail, o link chega em instantes.</p>
        </Alert>
        <BackToLogin />
      </SignedOut>
    );
  }

  const status = action.error?.status;
  const emailError = invalid || action.error?.fieldError("email") ? INVALID : undefined;

  return (
    <SignedOut>
      <DocumentTitle title="Recuperar senha" />
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Recuperar senha</h1>
        <p className="text-sm text-muted">Enviamos um link para você criar uma senha nova.</p>
      </div>
      {status === 429 ? (
        <Alert tone="warning" title="Muitas tentativas">
          <p>Aguarde um minuto antes de tentar de novo.</p>
        </Alert>
      ) : (
        action.error &&
        !emailError && (
          <Alert tone="danger" title="Não deu para enviar">
            <p>Confira sua conexão e tente de novo.</p>
          </Alert>
        )
      )}
      {/* `post`: se o JavaScript ainda não carregou, o e-mail não vai para a URL. */}
      <form method="post" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4">
        <Field label="E-mail" error={emailError}>
          {(control) => (
            <Input
              {...control}
              name="email"
              type="email"
              placeholder="voce@exemplo.org"
              autoComplete="email"
            />
          )}
        </Field>
        <BackToLogin />
        <Button type="submit" block loading={action.busy && "Enviando…"}>
          <Send aria-hidden="true" size={16} />
          Enviar link
        </Button>
      </form>
    </SignedOut>
  );
}
