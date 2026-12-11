"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { CampaignProgress } from "@/components/campaign-progress";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, apiVoid } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { campaignSchema, envelope, type Campaign } from "@/lib/api/schemas";
import { focusContentIfLost } from "@/lib/focus";
import { moneyInput, parseMoney } from "@/lib/format";
import { useOng } from "@/lib/session/ong";

const list = envelope(z.array(campaignSchema));
const one = envelope(campaignSchema);

export default function CampaignsPage() {
  const { slug } = useOng();
  const base = `/ongs/${slug}/campaigns`;
  const { data, error, mutate } = useApi(base, list);
  const [creating, setCreating] = useState(false);

  const newButton = (label: string) => <Button onClick={() => setCreating(true)}>{label}</Button>;

  return (
    <>
      <PageHeader
        title="Campanhas"
        actions={!creating && data?.length ? newButton("Nova campanha") : null}
      >
        <p className="text-muted">O valor arrecadado é informado à mão.</p>
      </PageHeader>

      {creating && (
        <CampaignForm
          title="Nova campanha"
          submitLabel="Criar campanha"
          onCancel={() => {
            setCreating(false);
            focusContentIfLost();
          }}
          onSubmit={async (body) => {
            await api(base, one, { method: "POST", body });
            setCreating(false);
            toast.success("Campanha criada.");
            await mutate();
          }}
        />
      )}

      {!data ? (
        <Pending
          error={error}
          loadingLabel="Carregando campanhas"
          errorTitle="Não foi possível carregar as campanhas."
          onRetry={() => mutate()}
        />
      ) : data.length === 0 ? (
        !creating && (
          <Card className="justify-items-center px-4 py-12 text-center">
            <h2 className="text-xl font-semibold">Nenhuma campanha</h2>
            <p className="text-muted">
              Crie uma meta para o catálogo mostrar o progresso das doações.
            </p>
            {newButton("Criar campanha")}
          </Card>
        )
      ) : (
        <ul className="grid gap-2">
          {data.map((campaign) => (
            <li key={campaign.id}>
              <CampaignCard path={`${base}/${campaign.id}`} campaign={campaign} reload={mutate} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CampaignCard({
  path,
  campaign,
  reload,
}: {
  path: string;
  campaign: Campaign;
  reload: () => Promise<unknown>;
}) {
  const action = useAction();
  const toggle = useAction();
  const [editing, setEditing] = useState(false);
  const [raised, setRaised] = useState(moneyInput(campaign.raised_cents));
  const [invalid, setInvalid] = useState(false);

  async function patch(body: Partial<Campaign>, message: string) {
    await api(path, one, { method: "PATCH", body });
    toast.success(message);
    await reload();
  }

  if (editing) {
    return (
      <CampaignForm
        title={`Editar ${campaign.title}`}
        submitLabel="Salvar campanha"
        campaign={campaign}
        onCancel={() => {
          setEditing(false);
          focusContentIfLost();
        }}
        onSubmit={async (body) => {
          await patch(body, "Campanha salva.");
          setEditing(false);
        }}
      />
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 font-semibold break-words">{campaign.title}</h2>
        <Badge tone={campaign.active ? "success" : "neutral"}>
          {campaign.active ? "Ativa" : "Encerrada"}
        </Badge>
      </div>
      {campaign.description && (
        <p className="text-sm break-words text-muted">{campaign.description}</p>
      )}
      <CampaignProgress raised={campaign.raised_cents} goal={campaign.goal_cents} />
      {(action.error ?? toggle.error) && (
        <Alert tone="danger" title={errorText((action.error ?? toggle.error)!)} />
      )}
      <form
        method="post"
        noValidate
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const cents = parseMoney(raised);
          setInvalid(cents === null);
          if (cents !== null) {
            void action.run(async () => {
              await patch({ raised_cents: cents }, "Valor atualizado.");
              setRaised(moneyInput(cents));
            });
          }
        }}
      >
        <Field
          label="Arrecadado até agora (R$)"
          error={invalid ? "Use um valor como 1.250,00." : undefined}
          className="md:max-w-xs"
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={raised}
              onChange={(e) => {
                setRaised(e.target.value);
                setInvalid(false);
              }}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" loading={action.busy && "Atualizando…"}>
            Atualizar valor<span className="sr-only"> de {campaign.title}</span>
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Editar<span className="sr-only"> {campaign.title}</span>
          </Button>
          <Button
            variant="secondary"
            loading={toggle.busy && "Salvando…"}
            onClick={() =>
              toggle.run(() =>
                patch(
                  { active: !campaign.active },
                  campaign.active ? "Campanha encerrada." : "Campanha reativada.",
                ),
              )
            }
          >
            {campaign.active ? "Encerrar" : "Reativar"}
            <span className="sr-only"> {campaign.title}</span>
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="destructive" disabled={action.busy || toggle.busy}>
                Excluir<span className="sr-only"> {campaign.title}</span>
              </Button>
            }
            title="Excluir a campanha?"
            description="Ela some do painel e do catálogo."
            confirmLabel="Excluir"
            loadingLabel="Excluindo…"
            destructive
            onConfirm={async () => {
              await apiVoid(path, { method: "DELETE" });
              toast.success("Campanha excluída.");
              await reload();
            }}
          />
        </div>
      </form>
    </Card>
  );
}

type CampaignBody = Pick<Campaign, "title" | "description" | "goal_cents" | "active">;

function CampaignForm({
  title,
  submitLabel,
  campaign,
  onSubmit,
  onCancel,
}: {
  title: string;
  submitLabel: string;
  campaign?: Campaign;
  onSubmit: (body: CampaignBody) => Promise<unknown>;
  onCancel: () => void;
}) {
  const action = useAction();
  const [errors, setErrors] = useState<{ title?: string; goal_cents?: string }>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("title")).trim();
    const goal = parseMoney(String(data.get("goal_cents")));
    const next = {
      title: name ? undefined : "Informe o título.",
      goal_cents: goal ? undefined : "A meta precisa ser maior que zero.",
    };
    setErrors(next);
    if (next.title || !goal) {
      const first = next.title ? "title" : "goal_cents";
      form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }
    await action.run(() =>
      onSubmit({
        title: name,
        description: String(data.get("description")).trim() || null,
        goal_cents: goal,
        active: data.get("active") === "on",
      }),
    );
  }

  const error = (field: "title" | "goal_cents") => errors[field] ?? action.error?.fieldError(field);

  return (
    <form method="post" noValidate onSubmit={submit} className={cardClass}>
      <h2 className="font-semibold break-words">{title}</h2>
      {action.error && <Alert tone="danger" title={errorText(action.error)} />}
      <Field label="Título" error={error("title")}>
        {(control) => (
          <Input
            {...control}
            name="title"
            maxLength={120}
            required
            autoFocus
            defaultValue={campaign?.title}
          />
        )}
      </Field>
      <Field label="Descrição (opcional)" help="Até 1000 caracteres.">
        {(control) => (
          <Textarea
            {...control}
            name="description"
            maxLength={1000}
            defaultValue={campaign?.description ?? ""}
          />
        )}
      </Field>
      <Field label="Meta (R$)" error={error("goal_cents")} className="md:max-w-xs">
        {(control) => (
          <Input
            {...control}
            name="goal_cents"
            inputMode="decimal"
            required
            defaultValue={campaign ? moneyInput(campaign.goal_cents) : ""}
          />
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          name="active"
          defaultChecked={campaign?.active ?? true}
          className="size-5 accent-primary"
        />
        Mostrar no catálogo
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={action.busy && "Salvando…"}>
          {submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
