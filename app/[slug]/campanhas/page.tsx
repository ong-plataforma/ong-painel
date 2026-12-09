"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { CampaignProgress } from "@/components/campaign-progress";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { campanhaSchema, envelope, type Campanha } from "@/lib/api/schemas";
import { focusContentIfLost } from "@/lib/focus";
import { moneyInput, parseMoney } from "@/lib/format";
import { useOng } from "@/lib/session/ong";

const list = envelope(z.array(campanhaSchema));
const one = envelope(campanhaSchema);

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
  campaign: Campanha;
  reload: () => Promise<unknown>;
}) {
  const action = useAction();
  const toggle = useAction();
  const [editing, setEditing] = useState(false);
  const [raised, setRaised] = useState(moneyInput(campaign.arrecadado_centavos));
  const [invalid, setInvalid] = useState(false);

  async function patch(body: Partial<Campanha>, message: string) {
    await api(path, one, { method: "PATCH", body });
    toast.success(message);
    await reload();
  }

  if (editing) {
    return (
      <CampaignForm
        title={`Editar ${campaign.titulo}`}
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
        <h2 className="min-w-0 font-semibold break-words">{campaign.titulo}</h2>
        <Badge tone={campaign.ativa ? "success" : "neutral"}>
          {campaign.ativa ? "Ativa" : "Encerrada"}
        </Badge>
      </div>
      {campaign.descricao && <p className="text-sm break-words text-muted">{campaign.descricao}</p>}
      <CampaignProgress raised={campaign.arrecadado_centavos} goal={campaign.meta_centavos} />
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
              await patch({ arrecadado_centavos: cents }, "Valor atualizado.");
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
            Atualizar valor<span className="sr-only"> de {campaign.titulo}</span>
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Editar<span className="sr-only"> {campaign.titulo}</span>
          </Button>
          <Button
            variant="secondary"
            loading={toggle.busy && "Salvando…"}
            onClick={() =>
              toggle.run(() =>
                patch(
                  { ativa: !campaign.ativa },
                  campaign.ativa ? "Campanha encerrada." : "Campanha reativada.",
                ),
              )
            }
          >
            {campaign.ativa ? "Encerrar" : "Reativar"}
            <span className="sr-only"> {campaign.titulo}</span>
          </Button>
        </div>
      </form>
    </Card>
  );
}

type CampaignBody = Pick<Campanha, "titulo" | "descricao" | "meta_centavos" | "ativa">;

function CampaignForm({
  title,
  submitLabel,
  campaign,
  onSubmit,
  onCancel,
}: {
  title: string;
  submitLabel: string;
  campaign?: Campanha;
  onSubmit: (body: CampaignBody) => Promise<unknown>;
  onCancel: () => void;
}) {
  const action = useAction();
  const [errors, setErrors] = useState<{ titulo?: string; meta_centavos?: string }>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const titulo = String(data.get("titulo")).trim();
    const meta = parseMoney(String(data.get("meta_centavos")));
    const next = {
      titulo: titulo ? undefined : "Informe o título.",
      meta_centavos: meta ? undefined : "A meta precisa ser maior que zero.",
    };
    setErrors(next);
    if (next.titulo || !meta) {
      const first = next.titulo ? "titulo" : "meta_centavos";
      form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }
    await action.run(() =>
      onSubmit({
        titulo,
        descricao: String(data.get("descricao")).trim() || null,
        meta_centavos: meta,
        ativa: data.get("ativa") === "on",
      }),
    );
  }

  const error = (field: "titulo" | "meta_centavos") =>
    errors[field] ?? action.error?.fieldError(field);

  return (
    <form method="post" noValidate onSubmit={submit} className={cardClass}>
      <h2 className="font-semibold break-words">{title}</h2>
      {action.error && <Alert tone="danger" title={errorText(action.error)} />}
      <Field label="Título" error={error("titulo")}>
        {(control) => (
          <Input
            {...control}
            name="titulo"
            maxLength={120}
            required
            autoFocus
            defaultValue={campaign?.titulo}
          />
        )}
      </Field>
      <Field label="Descrição (opcional)" help="Até 1000 caracteres.">
        {(control) => (
          <Textarea
            {...control}
            name="descricao"
            maxLength={1000}
            defaultValue={campaign?.descricao ?? ""}
          />
        )}
      </Field>
      <Field label="Meta (R$)" error={error("meta_centavos")} className="md:max-w-xs">
        {(control) => (
          <Input
            {...control}
            name="meta_centavos"
            inputMode="decimal"
            required
            defaultValue={campaign ? moneyInput(campaign.meta_centavos) : ""}
          />
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          name="ativa"
          defaultChecked={campaign?.ativa ?? true}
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
