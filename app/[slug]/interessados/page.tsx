"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { DataList } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select, Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useList } from "@/lib/api/list";
import { envelope, pedidoSchema, type Pedido, type Situacao } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPhone } from "@/lib/format";
import { SITUACAO } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const FILTERS: [Situacao | "", string][] = [
  ["", "Todos"],
  ["novo", "Novos"],
  ["conversa", "Em conversa"],
  ["aprovado", "Aprovados"],
  ["recusado", "Recusados"],
];

export default function QueuePage() {
  const { slug, perfil } = useOng();
  const [situacao, setSituacao] = useState<Situacao | "">("");
  const list = useList(
    `/ongs/${slug}/adoption-requests${situacao ? `?situacao=${situacao}` : ""}`,
    pedidoSchema,
  );

  return (
    <>
      <PageHeader
        title="Interessados"
        actions={
          perfil === "coordenacao" && (
            <Link
              href={`/${slug}/interessados/titular`}
              className={buttonVariants({ variant: "secondary" })}
            >
              Dados de um interessado
            </Link>
          )
        }
      />
      <div role="group" aria-label="Situação" className="flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={situacao === value}
            onClick={() => setSituacao(value)}
            className={cn(
              "min-h-11 rounded-full border border-border-strong bg-surface px-4 text-sm",
              situacao === value && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <DataList
        list={list}
        loadingLabel="Carregando a fila"
        errorTitle="Não foi possível carregar a fila."
        empty={
          <Card className="justify-items-center px-4 py-12 text-center">
            {situacao ? (
              <p>Nenhum pedido com essa situação.</p>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Nenhum interessado ainda</h2>
                <p className="text-muted">
                  Quando alguém demonstrar interesse no catálogo, o pedido aparece aqui.
                </p>
              </>
            )}
          </Card>
        }
      >
        {(pedido) => <RequestCard pedido={pedido} slug={slug} onSaved={list.reload} />}
      </DataList>
    </>
  );
}

function RequestCard({
  pedido,
  slug,
  onSaved,
}: {
  pedido: Pedido;
  slug: string;
  onSaved: () => Promise<unknown>;
}) {
  const action = useAction();
  const [situacao, setSituacao] = useState(pedido.situacao);
  const [anotacao, setAnotacao] = useState(pedido.anotacao ?? "");
  const approving = situacao === "aprovado" && pedido.situacao !== "aprovado";

  async function save() {
    await api(`/ongs/${slug}/adoption-requests/${pedido.id}`, envelope(pedidoSchema), {
      method: "PATCH",
      body: { situacao, anotacao: anotacao.trim() || null },
    });
    toast.success("Pedido salvo.");
    await onSaved();
  }

  const saveButton = (
    <Button
      variant="secondary"
      className="justify-self-start"
      loading={action.busy && "Salvando…"}
      onClick={approving ? undefined : () => action.run(save)}
    >
      Salvar<span className="sr-only"> pedido de {pedido.nome}</span>
    </Button>
  );

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 break-words">
          <h2 className="font-semibold">{pedido.nome}</h2>
          <div className="text-sm text-muted">
            {formatPhone(pedido.telefone)} · quer adotar {pedido.animal_nome} ·{" "}
            {formatDateTime(pedido.criado_em)}
          </div>
        </div>
        <Badge tone={SITUACAO[pedido.situacao].tone}>{SITUACAO[pedido.situacao].label}</Badge>
      </div>
      {action.error && <Alert tone="danger" title={errorText(action.error)} />}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Situação">
          {(control) => (
            <Select
              {...control}
              value={situacao}
              onChange={(e) => setSituacao(e.target.value as Situacao)}
              className="self-start"
            >
              {Object.entries(SITUACAO).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Anotação da equipe">
          {(control) => (
            <Textarea
              {...control}
              maxLength={1000}
              value={anotacao}
              onChange={(e) => setAnotacao(e.target.value)}
            />
          )}
        </Field>
      </div>
      {approving ? (
        <ConfirmDialog
          trigger={saveButton}
          title="Aprovar a adoção?"
          description={`${pedido.animal_nome} passa a adotado e sai do catálogo. Os outros pedidos continuam na fila.`}
          confirmLabel="Aprovar adoção"
          loadingLabel="Aprovando…"
          onConfirm={save}
        />
      ) : (
        saveButton
      )}
    </Card>
  );
}
