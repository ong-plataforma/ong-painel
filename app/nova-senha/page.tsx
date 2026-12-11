"use client";

import { Check, LogIn, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { NewPasswordFields } from "@/components/password-fields";
import { DocumentTitle, SignedOut } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAction } from "@/lib/action";
import { ApiError, apiVoid } from "@/lib/api/client";
import { checkNewPassword, type NewPasswordErrors } from "@/lib/password";

// Como no convite: o token vem no fragmento (nunca vai ao servidor), sai da barra
// de endereço e fica só em memória.
let captured = "";

function readToken(): string {
  captured = window.location.hash.slice(1) || captured;
  return captured;
}

const noSubscription = () => () => {};

/** P-T14. */
export default function NewPasswordPage() {
  const token = useSyncExternalStore(noSubscription, readToken, () => null);
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, [token]);

  const action = useAction();
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<NewPasswordErrors>({});
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const next = checkNewPassword(password, String(new FormData(form).get("confirmation")));
    setErrors(next);
    const first = next.password ? "password" : next.confirmation ? "confirmation" : null;
    if (first) {
      form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }
    await action.run(async () => {
      try {
        await apiVoid("/auth/password/reset", { method: "POST", body: { token, password } });
      } catch (error) {
        // Token morto não fica na memória: voltar a esta tela mostra o link vencido.
        if (error instanceof ApiError && error.status === 404) captured = "";
        throw error;
      }
      captured = "";
      setDone(true);
    });
  }

  if (done) {
    return (
      <SignedOut>
        <DocumentTitle title="Senha trocada" />
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Senha trocada</h1>
          <p className="text-sm text-muted">Entre com a senha nova.</p>
        </div>
        <Alert tone="success" title="Tudo certo">
          <p>Os outros acessos à sua conta foram encerrados.</p>
        </Alert>
        <Link href="/entrar" className={buttonVariants({ block: true })}>
          <LogIn aria-hidden="true" size={16} />
          Entrar
        </Link>
      </SignedOut>
    );
  }

  // 404: token inexistente, vencido ou já usado. No 422 o token continua valendo.
  if (token === "" || action.error?.status === 404) {
    return (
      <SignedOut>
        <DocumentTitle title="Nova senha" />
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Nova senha</h1>
          <p className="text-sm text-muted">Peça um link novo para continuar.</p>
        </div>
        <Alert tone="danger" title="Link vencido ou já usado">
          <p>Cada link funciona uma única vez.</p>
        </Alert>
        <Link
          href="/entrar"
          className="inline-flex min-h-11 items-center justify-self-start text-sm font-medium text-accent-text underline"
        >
          Voltar para Entrar
        </Link>
        <Link href="/recuperar-senha" className={buttonVariants({ block: true })}>
          <Send aria-hidden="true" size={16} />
          Pedir novo link
        </Link>
      </SignedOut>
    );
  }

  const passwordError = errors.password ?? action.error?.fieldError("password");

  return (
    <SignedOut>
      <DocumentTitle title="Nova senha" />
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Nova senha</h1>
        <p className="text-sm text-muted">
          Ao trocar, os outros acessos à sua conta são encerrados.
        </p>
      </div>
      {action.error && !passwordError && (
        <Alert tone="danger" title="Não deu para salvar">
          <p>
            {action.error.status === 429
              ? "Muitas tentativas. Espere um minuto e tente de novo."
              : "Confira sua conexão e tente de novo."}
          </p>
        </Alert>
      )}
      <form method="post" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4">
        <NewPasswordFields
          labels={["Nova senha", "Repita a nova senha"]}
          placeholders={["Nova senha", "Repita a senha"]}
          password={password}
          onChange={(value) => {
            setPassword(value);
            // O erro do envio anterior contradiria a lista, que já acompanha a digitação.
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          errors={{ password: passwordError, confirmation: errors.confirmation }}
        />
        <Button type="submit" block loading={action.busy && "Salvando…"}>
          <Check aria-hidden="true" size={16} />
          Salvar nova senha
        </Button>
      </form>
    </SignedOut>
  );
}
