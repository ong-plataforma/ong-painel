"use client";

import { Check, PenLine, Plus, RefreshCw, Trash2, X } from "lucide-react";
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
import { Card } from "@/components/ui/card";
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
  // `null`: nova campanha; um item: edição; `undefined`: a lista.
  const [editing, setEditing] = useState<Campaign | null | undefined>(undefined);

  function close() {
    setEditing(undefined);
    focusContentIfLost();
  }

  if (editing !== undefined) {
    return (
      <>
        <PageHeader title={editing ? "Editar campanha" : "Nova campanha"}>
          <p className="text-muted">Valores em reais.</p>
        </PageHeader>
        <CampaignForm
          campaign={editing ?? undefined}
          onCancel={close}
          onSubmit={async (body) => {
            await api(editing ? `${base}/${editing.id}` : base, one, {
              method: editing ? "PATCH" : "POST",
              body,
            });
            toast.success(editing ? "Campanha salva." : "Campanha criada.");
            await mutate();
            close();
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Campanhas"
        actions={
          <Button className="w-full sm:w-auto" onClick={() => setEditing(null)}>
            <Plus aria-hidden="true" size={16} />
            Nova campanha
          </Button>
        }
      >
        <p className="text-muted">Metas de arrecadação que o catálogo mostra.</p>
      </PageHeader>

      {!data ? (
        <Pending
          error={error}
          loadingLabel="Carregando campanhas"
          errorTitle="Não foi possível carregar as campanhas"
          onRetry={() => mutate()}
        />
      ) : data.length === 0 ? (
        <Alert title="Nenhuma campanha">
          <p>Use Nova campanha para criar a primeira.</p>
        </Alert>
      ) : (
        <ul className="grid gap-6">
          {data.map((campaign) => (
            <li key={campaign.id}>
              <CampaignCard
                path={`${base}/${campaign.id}`}
                campaign={campaign}
                reload={mutate}
                onEdit={() => setEditing(campaign)}
              />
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
  onEdit,
}: {
  path: string;
  campaign: Campaign;
  reload: () => Promise<unknown>;
  onEdit: () => void;
}) {
  const toggle = useAction();
  const ToggleIcon = campaign.active ? X : RefreshCw;

  return (
    <Card className="p-6">
      <div className="grid min-w-0 justify-items-start gap-4">
        <h2 className="max-w-full text-lg font-semibold break-words">{campaign.title}</h2>
        <Badge tone={campaign.active ? "success" : "neutral"}>
          {campaign.active ? "Ativa" : "Encerrada"}
        </Badge>
      </div>
      <CampaignProgress raised={campaign.raised_cents} goal={campaign.goal_cents} />
      {toggle.error && <Alert tone="danger" title={errorText(toggle.error)} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-2">
        <Button variant="secondary" onClick={onEdit}>
          <PenLine aria-hidden="true" size={16} />
          Editar<span className="sr-only"> {campaign.title}</span>
        </Button>
        <Button
          variant="outline"
          loading={toggle.busy && "Salvando…"}
          onClick={() =>
            toggle.run(async () => {
              await api(path, one, { method: "PATCH", body: { active: !campaign.active } });
              toast.success(campaign.active ? "Campanha encerrada." : "Campanha reativada.");
              await reload();
            })
          }
        >
          <ToggleIcon aria-hidden="true" size={16} />
          {campaign.active ? "Encerrar" : "Reativar"}
          <span className="sr-only"> {campaign.title}</span>
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="outline" disabled={toggle.busy}>
              <Trash2 aria-hidden="true" size={16} />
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
    </Card>
  );
}

type CampaignBody = Pick<Campaign, "title" | "description" | "goal_cents" | "raised_cents">;
type FieldName = "title" | "goal_cents" | "raised_cents";

function CampaignForm({
  campaign,
  onSubmit,
  onCancel,
}: {
  campaign?: Campaign;
  onSubmit: (body: CampaignBody) => Promise<unknown>;
  onCancel: () => void;
}) {
  const action = useAction();
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("title")).trim();
    const goal = parseMoney(String(data.get("goal_cents")));
    const typedRaised = String(data.get("raised_cents")).trim();
    // Vazio na criação vale zero (ainda não arrecadou). Na edição, vazio mantém o valor
    // atual: apagar o campo por engano não pode zerar o arrecadado.
    const raised = typedRaised ? parseMoney(typedRaised) : campaign ? campaign.raised_cents : 0;
    const next = {
      title: name ? undefined : "Erro: informe o título",
      goal_cents: goal ? undefined : "Erro: use o formato 1.250,00",
      raised_cents: raised === null ? "Erro: use o formato 1.250,00" : undefined,
    };
    setErrors(next);
    if (next.title || !goal || raised === null) {
      const first = next.title ? "title" : !goal ? "goal_cents" : "raised_cents";
      form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }
    await action.run(() =>
      onSubmit({
        title: name,
        description: String(data.get("description")).trim() || null,
        goal_cents: goal,
        raised_cents: raised,
      }),
    );
  }

  const error = (field: FieldName) => errors[field] ?? action.error?.fieldError(field);

  return (
    <form method="post" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4">
      {Object.values(errors).some(Boolean) || action.error?.status === 422 ? (
        <Alert tone="danger" title="A campanha não foi salva">
          <p>Confira os campos marcados.</p>
        </Alert>
      ) : (
        action.error && (
          <Alert tone="danger" title="Não deu para salvar">
            <p>Os dados continuam aqui. Tente de novo.</p>
          </Alert>
        )
      )}
      <Card className="gap-4 p-6">
        <h2 className="text-lg font-semibold">Dados da campanha</h2>
        <Field label="Título" help="Aparece no catálogo." error={error("title")}>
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
        <Field label="Descrição" help="Diga para que serve o dinheiro.">
          {(control) => (
            <Textarea
              {...control}
              name="description"
              maxLength={1000}
              defaultValue={campaign?.description ?? ""}
            />
          )}
        </Field>
        <Field label="Meta (R$)" help="Exemplo: 1.250,00" error={error("goal_cents")}>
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
        <Field
          label="Arrecadado (R$)"
          help="Atualize à mão quando receber."
          error={error("raised_cents")}
        >
          {(control) => (
            <Input
              {...control}
              name="raised_cents"
              inputMode="decimal"
              defaultValue={campaign ? moneyInput(campaign.raised_cents) : ""}
            />
          )}
        </Field>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-2">
          <Button type="submit" loading={action.busy && "Salvando…"}>
            <Check aria-hidden="true" size={16} />
            Salvar campanha
          </Button>
          <Button variant="outline" onClick={onCancel}>
            <X aria-hidden="true" size={16} />
            Cancelar
          </Button>
        </div>
      </Card>
    </form>
  );
}
