"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { Pending } from "@/components/data-list";
import { NewPasswordFields, PasswordInput } from "@/components/password-fields";
import { DocumentTitle, SignedOut } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { failureText, useAction } from "@/lib/action";
import { api, ApiError, apiVoid } from "@/lib/api/client";
import { envelope, invitationInfoSchema, type InvitationInfo } from "@/lib/api/schemas";
import { checkNewPassword, type NewPasswordErrors } from "@/lib/password";
import { ROLE_LABEL } from "@/lib/session/permissions";
import { useAuthActions } from "@/lib/session/session";

// O token vem no fragmento (nunca vai ao servidor) e sai da barra de endereço;
// fica só em memória. Usado ou vencido, a API passa a responder 404.
let captured = "";

function readToken(): string {
  captured = window.location.hash.slice(1) || captured;
  return captured;
}

const noSubscription = () => () => {};

export default function InvitationPage() {
  const token = useSyncExternalStore(noSubscription, readToken, () => null);
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, [token]);

  const { data, error, mutate } = useSWR(token ? ["invitation", token] : null, () =>
    api("/auth/invitations/show", envelope(invitationInfoSchema), {
      method: "POST",
      body: { token },
    }),
  );
  const invalid = token === "" || (error instanceof ApiError && [404, 422].includes(error.status));

  return (
    <SignedOut brand={data}>
      <DocumentTitle title="Convite" />
      {invalid ? (
        <>
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">Convite indisponível</h1>
            <p className="text-sm text-muted">Peça um novo convite à coordenação da ONG.</p>
          </div>
          <Alert tone="danger" title="Convite inválido ou expirado">
            <p>O link já foi usado ou passou de 7 dias.</p>
          </Alert>
          <Link href="/entrar" className={buttonVariants({ variant: "secondary", block: true })}>
            <LogIn aria-hidden="true" size={16} />
            Ir para Entrar
          </Link>
        </>
      ) : data ? (
        <Accept info={data} token={token!} />
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Aceitar convite</h1>
          <Pending
            error={error}
            loadingLabel="Conferindo o convite"
            errorTitle="Não foi possível conferir o convite"
            onRetry={() => mutate()}
          />
        </>
      )}
    </SignedOut>
  );
}

function Accept({ info, token }: { info: InvitationInfo; token: string }) {
  const router = useRouter();
  const { login, renew } = useAuthActions();
  const action = useAction();
  const [errors, setErrors] = useState<NewPasswordErrors & { name?: string }>({});
  const [password, setPassword] = useState("");

  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();

    if (info.needs_password) {
      const next = {
        name: name ? undefined : "Erro: informe seu nome.",
        ...checkNewPassword(password, String(data.get("confirmation"))),
      };
      setErrors(next);
      const first = next.name
        ? "name"
        : next.password
          ? "password"
          : next.confirmation
            ? "confirmation"
            : null;
      if (first) {
        form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
        return;
      }
    }

    const current = String(data.get("current") ?? "");
    if (!info.needs_password) {
      setErrors({ password: current ? undefined : "Erro: informe sua senha." });
      if (!current) {
        form.querySelector<HTMLInputElement>("[name=current]")?.focus();
        return;
      }
    }

    await action.run(async () => {
      const accept = (body: Record<string, unknown>) =>
        apiVoid("/auth/invitations/accept", { method: "POST", body });
      if (info.needs_password) {
        await accept({ token, name, password });
        await login(info.email, password);
      } else {
        // Entra antes de aceitar: senha errada não gasta o convite.
        await login(info.email, current);
        try {
          await accept({ token });
        } catch {
          // Já entrou: parar na tela de erro deixaria a pessoa logada sem saída.
          toast.error(
            "Você entrou, mas o convite não foi aceito. Ele pode ter vencido ou já ter sido usado.",
          );
          router.replace("/");
          return;
        }
        await renew();
      }
      router.replace("/");
    });
  }

  const nameError = errors.name ?? action.error?.fieldError("name");
  const passwordError = errors.password ?? action.error?.fieldError("password");

  return (
    <>
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Aceitar convite</h1>
        <p className="text-sm text-muted">
          Você foi convidado para a equipe como {ROLE_LABEL[info.role]}.
        </p>
      </div>
      {action.error && !nameError && !passwordError && (
        <Alert tone="danger" title="Não foi possível aceitar o convite">
          <p>{failureText(action.error, "Verifique a internet e tente de novo.")}</p>
        </Alert>
      )}
      <form method="post" noValidate onSubmit={accept} className="grid grid-cols-1 gap-4">
        {info.needs_password ? (
          <>
            <Field label="E-mail do convite">
              {(control) => (
                <Input {...control} type="email" value={info.email} disabled readOnly />
              )}
            </Field>
            <Field label="Nome" error={nameError}>
              {(control) => (
                <Input {...control} name="name" autoComplete="name" maxLength={120} required />
              )}
            </Field>
            <NewPasswordFields
              labels={["Senha", "Confirmar senha"]}
              password={password}
              onChange={(value) => {
                setPassword(value);
                // O erro do envio anterior contradiria a lista, que já acompanha a digitação.
                setErrors((current) => ({ ...current, password: undefined }));
              }}
              errors={{ password: passwordError, confirmation: errors.confirmation }}
            />
          </>
        ) : (
          <>
            <Alert tone="info" title="Já existe uma conta com este e-mail">
              <p>Entre com a senha atual para aceitar o convite.</p>
            </Alert>
            <Field label="E-mail">
              {(control) => (
                <Input {...control} type="email" value={info.email} disabled readOnly />
              )}
            </Field>
            <Field label="Senha" error={errors.password}>
              {(control) => (
                <PasswordInput {...control} name="current" autoComplete="current-password" />
              )}
            </Field>
          </>
        )}
        <Button
          type="submit"
          block
          loading={action.busy && (info.needs_password ? "Criando conta…" : "Entrando…")}
        >
          <LogIn aria-hidden="true" size={16} />
          {info.needs_password ? "Criar conta e entrar" : "Entrar e aceitar"}
        </Button>
      </form>
    </>
  );
}
