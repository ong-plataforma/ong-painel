"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { Pending } from "@/components/data-list";
import { DocumentTitle, NotFoundState } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select, Textarea } from "@/components/ui/input";
import { failureText, useAction } from "@/lib/action";
import { ApiError, api } from "@/lib/api/client";
import {
  adoptionRequestSchema,
  animalSchema,
  envelope,
  type AdoptionRequest,
  type AdoptionRequestStatus,
} from "@/lib/api/schemas";
import { formatPhone, timeAgo } from "@/lib/format";
import { ADOPTION_REQUEST_STATUS, SPECIES } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

export default function RequestPage() {
  const { slug } = useOng();
  const { id } = useParams<{ id: string }>();
  const base = `/ongs/${slug}/adoption-requests`;
  // Um GET pelo id: a fila não é lida para achar um pedido, e os outros nomes ficam fora.
  const { data, error, mutate } = useSWR(["adoption-request", base, id], () =>
    api(`${base}/${id}`, envelope(adoptionRequestSchema)),
  );
  const notFound = error instanceof ApiError && error.status === 404;

  return (
    <>
      {/* Título genérico: o nome da pessoa não entra na aba nem no histórico. */}
      <DocumentTitle title="Pedido" />
      <Link
        href={`/${slug}/interessados`}
        className="-mb-4 inline-flex min-h-11 items-center gap-2 justify-self-start px-4 text-sm font-medium"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Interessados
      </Link>
      {data ? (
        <Request
          key={data.id}
          path={`${base}/${data.id}`}
          request={data}
          onSaved={(saved) => mutate(saved, { revalidate: false })}
        />
      ) : notFound ? (
        <NotFoundState href={`/${slug}/interessados`} />
      ) : (
        <Pending
          error={error}
          loadingLabel="Carregando o pedido"
          errorTitle="Não foi possível carregar o pedido"
          onRetry={() => mutate()}
        />
      )}
    </>
  );
}

function Request({
  path,
  request,
  onSaved,
}: {
  path: string;
  request: AdoptionRequest;
  onSaved: (saved: AdoptionRequest) => unknown;
}) {
  const { slug } = useOng();
  const action = useAction();
  const [status, setStatus] = useState(request.status);
  const [note, setNote] = useState(request.note ?? "");
  const approving = status === "approved" && request.status !== "approved";
  // Espécie e idade são um complemento: sem elas, fica só o nome.
  const { data: animal } = useSWR(`/ongs/${slug}/animals/${request.animal_id}`, (key: string) =>
    api(key, envelope(animalSchema)),
  );
  const adopted = animal?.sex === "female" ? "adotada" : "adotado";
  const noteError = action.error?.fieldError("note");

  async function save() {
    const saved = await api(path, envelope(adoptionRequestSchema), {
      method: "PATCH",
      body: { status, note: note.trim() || null },
    });
    toast.success("Pedido salvo.");
    await onSaved(saved);
  }

  const saveButton = (
    <Button
      className="w-full justify-self-end sm:w-auto"
      loading={action.busy && "Salvando…"}
      onClick={approving ? undefined : () => action.run(save)}
    >
      <Check aria-hidden="true" size={16} />
      Salvar
    </Button>
  );

  return (
    <>
      <div className="grid min-w-0 justify-items-start gap-2 break-words">
        <h1 className="max-w-full text-2xl font-semibold">{request.name}</h1>
        <Badge tone={ADOPTION_REQUEST_STATUS[request.status].tone}>
          {ADOPTION_REQUEST_STATUS[request.status].label}
        </Badge>
        <p className="text-muted">Pedido feito {timeAgo(request.created_at)}.</p>
      </div>
      {action.error?.status === 409 ? (
        <Alert tone="warning" title={`${request.animal_name} já foi ${adopted}`}>
          <p>O pedido não foi aprovado.</p>
        </Alert>
      ) : (
        action.error &&
        !noteError && (
          <Alert tone="danger" title="Não foi possível salvar">
            <p>{failureText(action.error, "Verifique a conexão e tente de novo.")}</p>
          </Alert>
        )
      )}
      <Card className="p-6">
        <h2 className="text-lg font-semibold">Pedido</h2>
        <p className="break-words text-muted">
          Animal:{" "}
          {[request.animal_name, animal && SPECIES[animal.species], animal?.approximate_age]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="break-words text-muted">Telefone: {formatPhone(request.phone)}</p>
      </Card>
      <Card className="p-6">
        <h2 className="text-lg font-semibold">Atendimento</h2>
        <Field label="Situação">
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(e) => setStatus(e.target.value as AdoptionRequestStatus)}
            >
              {Object.entries(ADOPTION_REQUEST_STATUS).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Anotação" help="Até 1000 caracteres. Só a equipe vê." error={noteError}>
          {(control) => (
            <Textarea
              {...control}
              maxLength={1000}
              className="min-h-28"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
      </Card>
      {approving ? (
        <ConfirmDialog
          trigger={saveButton}
          title="Aprovar este pedido?"
          description={`${request.animal_name} passa a ${adopted} e sai do catálogo.`}
          confirmLabel="Aprovar"
          loadingLabel="Aprovando…"
          // O erro (inclusive o conflito) aparece na tela, com o diálogo fechado.
          onConfirm={() => action.run(save)}
        />
      ) : (
        saveButton
      )}
    </>
  );
}
