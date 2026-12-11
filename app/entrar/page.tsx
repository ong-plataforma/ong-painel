"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DocumentTitle, Standalone } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { safeReturnPath } from "@/lib/session/redirect";
import { useAuthActions } from "@/lib/session/session";

type Failure = "credentials" | "throttled" | "other";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuthActions();
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // O limite da API é por minuto.
  useEffect(() => {
    if (failure !== "throttled") return;
    const timer = setTimeout(() => setFailure(null), 60_000);
    return () => clearTimeout(timer);
  }, [failure]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));

    const next = {
      email: /^\S+@\S+$/.test(email) ? undefined : "Informe o seu e-mail.",
      password: password ? undefined : "Informe a sua senha.",
    };
    setErrors(next);
    const invalid = next.email ? "email" : next.password ? "password" : null;
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name=${invalid}]`)?.focus();
      return;
    }

    setSending(true);
    setFailure(null);
    try {
      await login(email, password);
      router.replace(safeReturnPath(params.get("voltar")));
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      setFailure(status === 422 ? "credentials" : status === 429 ? "throttled" : "other");
      setSending(false);
    }
  }

  return (
    <>
      {failure === "credentials" && <Alert tone="danger" title="E-mail ou senha não conferem." />}
      {failure === "throttled" && (
        <Alert tone="danger" title="Muitas tentativas.">
          <p>Espere um minuto e tente de novo.</p>
        </Alert>
      )}
      {failure === "other" && (
        <Alert tone="danger" title="Não foi possível entrar.">
          <p>Confira a conexão e tente de novo.</p>
        </Alert>
      )}
      {!failure && params.get("expirou") && (
        <Alert tone="warning" title="Sua sessão expirou.">
          <p>Entre de novo para continuar de onde parou.</p>
        </Alert>
      )}
      {/* `post`: se o JavaScript ainda não carregou, a senha não vai para a URL. */}
      <form method="post" noValidate onSubmit={submit} className={cardClass}>
        <Field label="E-mail" error={errors.email}>
          {(control) => <Input {...control} name="email" type="email" autoComplete="email" />}
        </Field>
        <Field label="Senha" error={errors.password}>
          {(control) => (
            <Input {...control} name="password" type="password" autoComplete="current-password" />
          )}
        </Field>
        <Link href="/recuperar-senha" className="justify-self-start py-2 text-sm underline">
          Esqueci minha senha
        </Link>
        <Button
          type="submit"
          block
          loading={sending && "Entrando…"}
          disabled={failure === "throttled"}
        >
          Entrar
        </Button>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <Standalone>
      <DocumentTitle title="Entrar" />
      <h1 className="text-2xl font-semibold">Entrar</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="text-sm text-muted">O acesso é por convite da coordenação da ONG.</p>
    </Standalone>
  );
}
