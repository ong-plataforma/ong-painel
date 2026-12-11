"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DocumentTitle, SignedOut } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
      email: /^\S+@\S+\.\S+$/.test(email) ? undefined : "Erro: informe um e-mail válido.",
      password: password ? undefined : "Erro: informe sua senha.",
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
      {failure === "credentials" && (
        <Alert tone="danger" title="E-mail ou senha incorretos">
          <p>Confira os dados e tente de novo.</p>
        </Alert>
      )}
      {failure === "throttled" && (
        <Alert tone="warning" title="Muitas tentativas">
          <p>Aguarde um minuto antes de tentar de novo.</p>
        </Alert>
      )}
      {failure === "other" && (
        <Alert tone="danger" title="Sem conexão">
          <p>Verifique a internet e tente de novo.</p>
        </Alert>
      )}
      {!failure && params.get("expirou") && (
        <Alert tone="info" title="Sua sessão expirou">
          <p>Entre de novo para continuar de onde parou.</p>
        </Alert>
      )}
      {/* `post`: se o JavaScript ainda não carregou, a senha não vai para a URL. */}
      <form method="post" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4">
        <Field label="E-mail" error={errors.email}>
          {(control) => (
            <Input
              {...control}
              name="email"
              type="email"
              placeholder="nome@ong.org"
              autoComplete="email"
            />
          )}
        </Field>
        <Field label="Senha" error={errors.password}>
          {(control) => (
            <Input
              {...control}
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          )}
        </Field>
        <Link
          href="/recuperar-senha"
          className="inline-flex min-h-11 items-center justify-self-start text-sm font-medium text-accent-text underline"
        >
          Esqueci minha senha
        </Link>
        <Button
          type="submit"
          block
          loading={sending && "Entrando…"}
          disabled={failure === "throttled"}
        >
          <LogIn aria-hidden="true" size={16} />
          Entrar
        </Button>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <SignedOut>
      <DocumentTitle title="Entrar" />
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Entrar</h1>
        <p className="text-sm text-muted">Acesse o painel da sua ONG.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </SignedOut>
  );
}
