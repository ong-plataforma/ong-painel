"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { z } from "zod";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, ApiError, apiVoid } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import {
  envelope,
  invitationSchema,
  memberSchema,
  type Invitation,
  type Member,
  type Role,
} from "@/lib/api/schemas";
import { formatDate } from "@/lib/format";
import { useOng } from "@/lib/session/ong";
import { ROLE_LABEL } from "@/lib/session/permissions";
import { useSession } from "@/lib/session/session";

const members = envelope(z.array(memberSchema));
const invitations = envelope(z.array(invitationSchema));
const LAST_ADMIN = "Dê o perfil de coordenação a outra pessoa antes de mudar ou remover esta.";

type Notice = { tone: "success" | "warning" | "danger"; title: string; text: string };

const RESENT: Notice = {
  tone: "success",
  title: "Convite reenviado",
  text: "O link anterior deixou de valer.",
};

function resendFailure(error: unknown): Notice {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 404) {
    return {
      tone: "danger",
      title: "Pessoa ou convite não encontrado",
      text: "A lista foi atualizada.",
    };
  }
  if (status === 429) {
    return {
      tone: "warning",
      title: "Muitos convites em pouco tempo",
      text: "Aguarde 1 minuto para enviar outro.",
    };
  }
  return {
    tone: "danger",
    title: "Não foi possível reenviar",
    text: error instanceof ApiError ? errorText(error) : "Tente de novo.",
  };
}

const roleOptions = Object.entries(ROLE_LABEL).map(([value, label]) => (
  <option key={value} value={value}>
    {label}
  </option>
));

export default function TeamPage() {
  const { slug } = useOng();
  const base = `/ongs/${slug}`;
  const team = useApi(`${base}/members`, members);
  const pending = useApi(`${base}/invitations`, invitations);
  const session = useSession();
  const { mutate } = useSWRConfig();
  const [notice, setNotice] = useState<Notice | null>(null);

  // O aviso fica na página: o reenvio troca o convite por outro e a linha antiga some.
  async function resend(id: string) {
    setNotice(null);
    let next = RESENT;
    try {
      await api(`${base}/invitations/${id}/resend`, envelope(invitationSchema), { method: "POST" });
    } catch (error) {
      next = resendFailure(error);
    }
    await pending.mutate();
    setNotice(next);
  }

  // Mudar o próprio vínculo muda o menu e o acesso: a sessão é relida.
  async function changed(member: Member) {
    setNotice(null);
    if (member.email === session.data?.email) await mutate("/auth/me");
    else await team.mutate();
  }

  return (
    <>
      <PageHeader title="Pessoas" />
      <InviteForm
        base={base}
        onInvited={() => {
          setNotice(null);
          return pending.mutate();
        }}
      />
      {notice && (
        <Alert tone={notice.tone} title={notice.title}>
          <p>{notice.text}</p>
        </Alert>
      )}

      {team.data ? (
        <ul className="grid gap-2">
          {team.data.map((member) => (
            <MemberRow
              key={member.id}
              base={base}
              member={member}
              you={member.email === session.data?.email}
              onChanged={() => changed(member)}
            />
          ))}
        </ul>
      ) : (
        <Pending
          error={team.error}
          loadingLabel="Carregando pessoas"
          errorTitle="Não foi possível carregar as pessoas."
          onRetry={() => team.mutate()}
        />
      )}

      <h2 className="font-semibold">Convites pendentes</h2>
      {!pending.data ? (
        <Pending
          error={pending.error}
          loadingLabel="Carregando convites"
          errorTitle="Não foi possível carregar os convites."
          onRetry={() => pending.mutate()}
        />
      ) : pending.data.length === 0 ? (
        <Card className="justify-items-center px-4 py-8 text-center">
          <p className="text-muted">Nenhum convite esperando resposta.</p>
        </Card>
      ) : (
        <ul className="grid gap-2">
          {pending.data.map((invite) => (
            <InviteRow
              key={invite.id}
              base={base}
              invite={invite}
              onResend={() => resend(invite.id)}
              onRevoked={() => {
                setNotice(null);
                return pending.mutate();
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}

const rowClass =
  "flex flex-wrap items-center gap-3 rounded-box border border-border bg-surface px-4 py-3";

function InviteForm({ base, onInvited }: { base: string; onInvited: () => unknown }) {
  const action = useAction();
  const [missing, setMissing] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const invalid = !/^\S+@\S+$/.test(email);
    setMissing(invalid);
    if (invalid) {
      form.querySelector<HTMLInputElement>("[name=email]")?.focus();
      return;
    }
    await action.run(async () => {
      await api(`${base}/invitations`, envelope(invitationSchema), {
        method: "POST",
        body: { email, role: data.get("role") },
      });
      form.reset();
      toast.success("Convite enviado.");
      await onInvited();
    });
  }

  const emailError = missing ? "Informe um e-mail válido." : action.error?.fieldError("email");

  return (
    <form method="post" noValidate onSubmit={submit} className={cardClass}>
      <h2 className="font-semibold">Convidar pessoa</h2>
      {action.error && !emailError && <Alert tone="danger" title={errorText(action.error)} />}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="E-mail" error={emailError}>
          {(control) => (
            <Input {...control} name="email" type="email" autoComplete="off" required />
          )}
        </Field>
        <Field label="Perfil">
          {(control) => (
            <Select {...control} name="role" defaultValue="care">
              {roleOptions}
            </Select>
          )}
        </Field>
      </div>
      <Button type="submit" className="justify-self-start" loading={action.busy && "Enviando…"}>
        Enviar convite
      </Button>
    </form>
  );
}

function MemberRow({
  base,
  member,
  you,
  onChanged,
}: {
  base: string;
  member: Member;
  you: boolean;
  onChanged: () => Promise<unknown>;
}) {
  const action = useAction();
  const [role, setRole] = useState<Role>(member.role);
  const path = `${base}/members/${member.id}`;
  const select = useRef<HTMLSelectElement>(null);

  return (
    <li className={rowClass}>
      <div className="min-w-0 flex-[1_1_12rem] break-words">
        <strong>
          {member.name}
          {you && " (você)"}
        </strong>
        <div className="text-sm text-muted">{member.email}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          ref={select}
          aria-label={`Perfil de ${member.name}`}
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role);
            action.reset();
          }}
          className="w-auto"
        >
          {roleOptions}
        </Select>
        {/* Salvar à parte: percorrer as opções pelo teclado não muda permissão. */}
        {role !== member.role && (
          <Button
            loading={action.busy && "Salvando…"}
            onClick={() =>
              action.run(async () => {
                await apiVoid(path, { method: "PATCH", body: { role } });
                toast.success("Perfil alterado.");
                await onChanged();
                // O botão "Salvar" some: o foco volta para o campo da mesma pessoa.
                select.current?.focus();
              })
            }
          >
            Salvar<span className="sr-only"> perfil de {member.name}</span>
          </Button>
        )}
        <ConfirmDialog
          trigger={
            <Button variant="destructive">
              Remover<span className="sr-only"> {member.name}</span>
            </Button>
          }
          title={`Remover ${member.name}?`}
          description={`${member.name} perde o acesso a esta ONG. A conta e o acesso a outras ONGs continuam.`}
          confirmLabel="Remover"
          loadingLabel="Removendo…"
          destructive
          onConfirm={async () => {
            await apiVoid(path, { method: "DELETE" });
            await onChanged();
          }}
        />
      </div>
      {action.error && (
        <div className="basis-full">
          <Alert tone="danger" title={errorText(action.error)}>
            {action.error.status === 409 && <p>{LAST_ADMIN}</p>}
          </Alert>
        </div>
      )}
    </li>
  );
}

function InviteRow({
  base,
  invite,
  onResend,
  onRevoked,
}: {
  base: string;
  invite: Invitation;
  onResend: () => Promise<unknown>;
  onRevoked: () => Promise<unknown>;
}) {
  const action = useAction();
  const resend = useAction();

  return (
    <li className={rowClass}>
      <div className="min-w-0 flex-[1_1_12rem] break-words">
        <strong>{invite.email}</strong>
        <div className="text-sm text-muted">
          {ROLE_LABEL[invite.role]} · vence em {formatDate(invite.expires_at)}
        </div>
        {action.error && <p className="text-sm text-danger">{errorText(action.error)}</p>}
      </div>
      <Button
        variant="secondary"
        loading={resend.busy && "Reenviando…"}
        disabled={action.busy}
        onClick={() => resend.run(onResend)}
      >
        Reenviar<span className="sr-only"> convite de {invite.email}</span>
      </Button>
      <Button
        variant="secondary"
        disabled={resend.busy}
        loading={action.busy && "Cancelando…"}
        onClick={() =>
          action.run(async () => {
            await apiVoid(`${base}/invitations/${invite.id}`, { method: "DELETE" });
            await onRevoked();
          })
        }
      >
        Cancelar convite<span className="sr-only"> de {invite.email}</span>
      </Button>
    </li>
  );
}
