"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { Pending } from "@/components/data-list";
import { NewPasswordFields } from "@/components/password-fields";
import { DocumentTitle, Standalone } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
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
    <Standalone>
      <DocumentTitle title="Convite" />
      {invalid ? (
        <>
          <h1 className="text-2xl font-semibold">Convite</h1>
          <Alert tone="danger" title="Este convite não vale mais.">
            <p>
              Ele pode ter vencido, sido cancelado ou já ter sido usado. Peça um novo à coordenação
              da ONG.
            </p>
            <Link href="/entrar" className={buttonVariants({ variant: "secondary" })}>
              Ir para a entrada
            </Link>
          </Alert>
        </>
      ) : data ? (
        <Accept info={data} token={token!} />
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Convite</h1>
          <Pending
            error={error}
            loadingLabel="Conferindo o convite"
            errorTitle="Não foi possível conferir o convite."
            onRetry={() => mutate()}
          />
        </>
      )}
    </Standalone>
  );
}

function Accept({ info, token }: { info: InvitationInfo; token: string }) {
  const router = useRouter();
  const { login } = useAuthActions();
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
        name: name ? undefined : "Informe o seu nome.",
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

    await action.run(async () => {
      await apiVoid("/auth/invitations/accept", {
        method: "POST",
        body: info.needs_password ? { token, name, password } : { token },
      });
      if (info.needs_password) {
        await login(info.email, password);
        router.replace("/");
      } else {
        toast.success("Convite aceito. Entre com a sua senha.");
        router.replace("/entrar");
      }
    });
  }

  const nameError = errors.name ?? action.error?.fieldError("name");
  const passwordError = errors.password ?? action.error?.fieldError("password");

  return (
    <>
      <h1 className="text-2xl font-semibold">Convite para {info.ong_name}</h1>
      <p className="break-words">
        Você vai entrar como <strong>{ROLE_LABEL[info.role]}</strong> com o e-mail{" "}
        <strong>{info.email}</strong>.
      </p>
      {action.error && !nameError && !passwordError && (
        <Alert tone="danger" title={errorText(action.error)} />
      )}
      <form method="post" noValidate onSubmit={accept} className={cardClass}>
        {info.needs_password ? (
          <>
            <Field label="Seu nome" error={nameError}>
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
          <p>Você já tem conta. Aceite o convite e entre com a sua senha.</p>
        )}
        <Button type="submit" block loading={action.busy && "Aceitando…"}>
          {info.needs_password ? "Criar conta e entrar" : "Aceitar convite"}
        </Button>
      </form>
    </>
  );
}
