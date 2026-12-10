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
import {
  adoptionRequestSchema,
  envelope,
  type AdoptionRequest,
  type AdoptionRequestStatus,
} from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { formatDateTime, formatPhone } from "@/lib/format";
import { ADOPTION_REQUEST_STATUS } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const FILTERS: [AdoptionRequestStatus | "", string][] = [
  ["", "Todos"],
  ["new", "Novos"],
  ["contacted", "Em conversa"],
  ["approved", "Aprovados"],
  ["rejected", "Recusados"],
];

export default function QueuePage() {
  const { slug, role } = useOng();
  const [status, setStatus] = useState<AdoptionRequestStatus | "">("");
  const list = useList(
    `/ongs/${slug}/adoption-requests${status ? `?status=${status}` : ""}`,
    adoptionRequestSchema,
  );

  return (
    <>
      <PageHeader
        title="Interessados"
        actions={
          role === "coordinator" && (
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
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
            className={cn(
              "min-h-11 rounded-full border border-border-strong bg-surface px-4 text-sm text-foreground transition-colors duration-150 hover:bg-neutral-soft",
              status === value &&
                "border-primary bg-primary text-primary-foreground hover:bg-primary-hover",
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
            {status ? (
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
        {(request) => <RequestCard request={request} slug={slug} onSaved={list.reload} />}
      </DataList>
    </>
  );
}

function RequestCard({
  request,
  slug,
  onSaved,
}: {
  request: AdoptionRequest;
  slug: string;
  onSaved: () => Promise<unknown>;
}) {
  const action = useAction();
  const [status, setStatus] = useState(request.status);
  const [note, setNote] = useState(request.note ?? "");
  const approving = status === "approved" && request.status !== "approved";

  async function save() {
    await api(`/ongs/${slug}/adoption-requests/${request.id}`, envelope(adoptionRequestSchema), {
      method: "PATCH",
      body: { status, note: note.trim() || null },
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
      Salvar<span className="sr-only"> pedido de {request.name}</span>
    </Button>
  );

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 break-words">
          <h2 className="font-semibold">{request.name}</h2>
          <div className="text-sm text-muted">
            {formatPhone(request.phone)} · quer adotar {request.animal_name} ·{" "}
            {formatDateTime(request.created_at)}
          </div>
        </div>
        <Badge tone={ADOPTION_REQUEST_STATUS[request.status].tone}>
          {ADOPTION_REQUEST_STATUS[request.status].label}
        </Badge>
      </div>
      {action.error && <Alert tone="danger" title={errorText(action.error)} />}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Situação">
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(e) => setStatus(e.target.value as AdoptionRequestStatus)}
              className="self-start"
            >
              {Object.entries(ADOPTION_REQUEST_STATUS).map(([value, { label }]) => (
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
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
      </div>
      {approving ? (
        <ConfirmDialog
          trigger={saveButton}
          title="Aprovar a adoção?"
          description={`${request.animal_name} passa a adotado e sai do catálogo. Os outros pedidos continuam na fila.`}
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
