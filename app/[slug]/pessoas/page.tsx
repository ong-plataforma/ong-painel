"use client";

import { RefreshCw, Trash2, UserPlus, Send, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { z } from "zod";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Loading } from "@/components/ui/skeleton";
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
import { invitationSentAt, timeAgo } from "@/lib/format";
import { useOng } from "@/lib/session/ong";
import { ROLE_LABEL } from "@/lib/session/permissions";
import { useSession } from "@/lib/session/session";

const members = envelope(z.array(memberSchema));
const invitations = envelope(z.array(invitationSchema));
type Notice = { tone: "success" | "warning" | "danger"; title: string; text: string };

const LAST_ADMIN: Notice = {
  tone: "danger",
  title: "A ONG precisa de uma coordenação",
  text: "Dê o perfil Coordenação a outra pessoa antes.",
};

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
      text: "Recarregue a lista.",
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
      <PageHeader
        title="Pessoas"
        actions={
          <InviteDialog
            base={base}
            onInvited={(email) => {
              setNotice({
                tone: "success",
                title: "Convite enviado",
                text: `${email} recebe o link por e-mail.`,
              });
              return pending.mutate();
            }}
          />
        }
      >
        <p className="text-muted">Quem tem acesso ao painel desta ONG.</p>
      </PageHeader>
      {notice && (
        <Alert tone={notice.tone} title={notice.title}>
          <p>{notice.text}</p>
        </Alert>
      )}

      {!team.data && !pending.data && !team.error && !pending.error ? (
        <Loading label="Carregando pessoas" />
      ) : (
        <>
          <section aria-labelledby="equipe-titulo" className={cardClass}>
            <h2 id="equipe-titulo" className="text-lg font-semibold">
              Equipe
            </h2>
            {team.data ? (
              <ul className="grid gap-4">
                {team.data.map((member) => (
                  <MemberRow
                    key={member.id}
                    base={base}
                    member={member}
                    you={member.email === session.data?.email}
                    onChanged={() => changed(member)}
                    onRefused={() => setNotice(LAST_ADMIN)}
                  />
                ))}
              </ul>
            ) : (
              <Pending
                error={team.error}
                loadingLabel="Carregando pessoas"
                errorTitle="Não foi possível carregar as pessoas"
                onRetry={() => team.mutate()}
              />
            )}
          </section>

          {pending.data?.length === 0 ? (
            <Alert title="Nenhum convite pendente">
              <p>Use Convidar para chamar alguém.</p>
            </Alert>
          ) : (
            <section aria-labelledby="convites-titulo" className={cardClass}>
              <h2 id="convites-titulo" className="text-lg font-semibold">
                Convites pendentes
              </h2>
              {!pending.data ? (
                <Pending
                  error={pending.error}
                  loadingLabel="Carregando convites"
                  errorTitle="Não foi possível carregar os convites"
                  onRetry={() => pending.mutate()}
                />
              ) : (
                <ul className="grid gap-4">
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
            </section>
          )}
        </>
      )}
    </>
  );
}

const rowClass = "flex flex-wrap items-center justify-between gap-3";

/** Convite num diálogo: o botão Enviar convite só fecha o diálogo se a API aceitar. */
function InviteDialog({
  base,
  onInvited,
}: {
  base: string;
  onInvited: (email: string) => unknown;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("care");
  const [missing, setMissing] = useState(false);
  // Erro de campo que a API devolve (422), como "já faz parte da equipe": aparece só no campo.
  const [apiEmail, setApiEmail] = useState<string | undefined>();
  // Os demais erros (500, 429) aparecem no diálogo, uma vez, no lugar do alerta padrão.
  const [general, setGeneral] = useState<string | undefined>();
  const field = useRef<HTMLInputElement>(null);

  function validate() {
    const valid = /^\S+@\S+$/.test(email.trim());
    setMissing(!valid);
    setApiEmail(undefined);
    setGeneral(undefined);
    if (!valid) field.current?.focus();
    return valid;
  }

  function reset() {
    setEmail("");
    setRole("care");
    setMissing(false);
    setApiEmail(undefined);
    setGeneral(undefined);
  }

  return (
    <ConfirmDialog
      trigger={
        <Button className="w-full sm:w-auto">
          <UserPlus aria-hidden="true" size={16} />
          Convidar
        </Button>
      }
      title="Convidar pessoa"
      description="Ela recebe um link por e-mail."
      confirmLabel="Enviar convite"
      confirmIcon={<Send aria-hidden="true" size={16} />}
      loadingLabel="Enviando…"
      validate={validate}
      form
      initialFocus={field}
      hideError
      onClose={reset}
      onConfirm={async () => {
        try {
          await api(`${base}/invitations`, envelope(invitationSchema), {
            method: "POST",
            body: { email: email.trim(), role },
          });
        } catch (error) {
          const fieldError = error instanceof ApiError ? error.fieldError("email") : undefined;
          if (fieldError) setApiEmail(fieldError);
          else
            setGeneral(
              error instanceof ApiError ? errorText(error) : "Algo falhou. Tente de novo.",
            );
          throw error;
        }
        const sent = email.trim();
        reset();
        await onInvited(sent);
      }}
    >
      {general && <Alert tone="danger" title={general} />}
      <Field
        label="E-mail"
        help="O convite vale por 7 dias."
        error={missing ? "Erro: informe um e-mail válido" : apiEmail}
      >
        {(control) => (
          <Input
            {...control}
            ref={field}
            type="email"
            placeholder="nome@ong.org"
            autoComplete="off"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setApiEmail(undefined);
            }}
          />
        )}
      </Field>
      <Field label="Perfil">
        {(control) => (
          <Select {...control} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {roleOptions}
          </Select>
        )}
      </Field>
    </ConfirmDialog>
  );
}

function MemberRow({
  base,
  member,
  you,
  onChanged,
  onRefused,
}: {
  base: string;
  member: Member;
  you: boolean;
  onChanged: () => Promise<unknown>;
  /** A API recusou deixar a ONG sem coordenação (409). */
  onRefused: () => void;
}) {
  const action = useAction();
  const [role, setRole] = useState<Role>(member.role);
  const path = `${base}/members/${member.id}`;
  const select = useRef<HTMLSelectElement>(null);

  return (
    <li className="grid gap-2">
      <div className={rowClass}>
        <div className="grid min-w-0 flex-[1_1_12rem] gap-1 break-words">
          <span>
            {member.name}
            {you && " (você)"}
          </span>
          <div className="text-muted">{member.email}</div>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-2 sm:items-end">
          <Field label="Perfil">
            {(control) => (
              <Select
                {...control}
                ref={select}
                aria-label={`Perfil de ${member.name}`}
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as Role);
                  action.reset();
                }}
                className="sm:w-70 sm:max-w-full"
              >
                {roleOptions}
              </Select>
            )}
          </Field>
          {/* Salvar à parte: percorrer as opções pelo teclado não muda permissão. */}
          {role !== member.role && (
            <Button
              loading={action.busy && "Salvando…"}
              onClick={() =>
                action.run(async () => {
                  try {
                    await apiVoid(path, { method: "PATCH", body: { role } });
                  } catch (error) {
                    if (!(error instanceof ApiError && error.status === 409)) throw error;
                    onRefused();
                    return;
                  }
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
          {/* Sem Remover na própria linha: o espaço mantém os campos alinhados. */}
          {you && <span aria-hidden="true" className="hidden w-29 sm:block" />}
          {!you && (
            <ConfirmDialog
              trigger={
                <Button variant="outline">
                  <Trash2 aria-hidden="true" size={16} />
                  Remover<span className="sr-only"> {member.name}</span>
                </Button>
              }
              title={`Remover ${member.name}?`}
              description={`${member.name.split(" ")[0]} perde o acesso a esta ONG.`}
              confirmLabel="Remover"
              loadingLabel="Removendo…"
              destructive
              onConfirm={async () => {
                try {
                  await apiVoid(path, { method: "DELETE" });
                } catch (error) {
                  if (!(error instanceof ApiError && error.status === 409)) throw error;
                  // O diálogo fecha e a explicação fica na página.
                  onRefused();
                  return;
                }
                await onChanged();
              }}
            />
          )}
        </div>
      </div>
      {action.error && <Alert tone="danger" title={errorText(action.error)} />}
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
  const resend = useAction();

  return (
    <li className="grid gap-2">
      <div className={rowClass}>
        <div className="grid min-w-0 flex-[1_1_12rem] gap-1 break-words">
          <span>{invite.email}</span>
          <div className="text-muted">
            {ROLE_LABEL[invite.role]} · enviado {timeAgo(invitationSentAt(invite.expires_at))}
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-2 sm:items-center">
          <div>
            <Badge tone="warning">Convite pendente</Badge>
          </div>
          <Button
            variant="secondary"
            loading={resend.busy && "Reenviando…"}
            onClick={() => resend.run(onResend)}
          >
            <RefreshCw aria-hidden="true" size={16} />
            Reenviar <span className="sr-only">convite de {invite.email}</span>
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="outline" disabled={resend.busy}>
                <X aria-hidden="true" size={16} />
                Cancelar <span className="sr-only">convite de {invite.email}</span>
              </Button>
            }
            title="Cancelar o convite?"
            description={`O link enviado a ${invite.email} deixa de funcionar.`}
            cancelLabel="Voltar"
            confirmLabel="Cancelar convite"
            loadingLabel="Cancelando…"
            destructive
            onConfirm={async () => {
              await apiVoid(`${base}/invitations/${invite.id}`, { method: "DELETE" });
              await onRevoked();
            }}
          />
        </div>
      </div>
    </li>
  );
}
