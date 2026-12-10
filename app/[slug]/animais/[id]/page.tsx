"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { AnimalForm } from "@/components/animal-form";
import { PageHeader } from "@/components/page-header";
import { PhotoGrid } from "@/components/photo-grid";
import { DocumentTitle, ErrorState } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Loading } from "@/components/ui/skeleton";
import { errorText, useAction } from "@/lib/action";
import { api, ApiError, apiVoid } from "@/lib/api/client";
import { animalSchema, envelope, type Animal } from "@/lib/api/schemas";
import { ANIMAL_STATUS, PUBLICATION } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const schema = envelope(animalSchema);

export default function AnimalPage() {
  const { id } = useParams<{ id: string }>();
  const { slug, role } = useOng();
  const path = `/ongs/${slug}/animals/${encodeURIComponent(id)}`;
  const { data: animal, error, mutate } = useSWR(path, (key: string) => api(key, schema));

  if (error instanceof ApiError && error.status === 404) {
    return (
      <>
        <DocumentTitle title="Animal não encontrado" />
        <Alert tone="danger" title="Animal não encontrado.">
          <p>Ele pode ter sido apagado.</p>
          <Link href={`/${slug}/animais`} className={buttonVariants({ variant: "secondary" })}>
            Voltar para animais
          </Link>
        </Alert>
      </>
    );
  }
  if (!animal) {
    return (
      <>
        <DocumentTitle title="Animal" />
        {error ? (
          <ErrorState title="Não foi possível carregar o animal." onRetry={() => mutate()} />
        ) : (
          <Loading label="Carregando o animal" />
        )}
      </>
    );
  }

  return (
    <Editor
      key={animal.id}
      animal={animal}
      path={path}
      slug={slug}
      coordinator={role === "coordinator"}
      onChange={(next) => mutate(next, { revalidate: false })}
      onStale={() => mutate()}
    />
  );
}

function Editor({
  animal,
  path,
  slug,
  coordinator,
  onChange,
  onStale,
}: {
  animal: Animal;
  path: string;
  slug: string;
  coordinator: boolean;
  onChange: (animal: Animal) => void;
  onStale: () => void;
}) {
  const router = useRouter();
  const submit = useAction();
  const statusAction = useAction();
  const [status, setStatus] = useState(animal.status);

  /** Escrita que devolve o animal atualizado. Em conflito, recarrega o estado atual. */
  async function write(suffix: string, options: Parameters<typeof api>[2]) {
    try {
      onChange(await api(`${path}${suffix}`, schema, options));
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) onStale();
      throw error;
    }
  }

  const draft = animal.publication === "draft";

  return (
    <>
      <PageHeader
        title={animal.name}
        back={{ href: `/${slug}/animais`, label: "Voltar para animais" }}
        actions={
          draft && (
            <>
              <ConfirmDialog
                trigger={<Button variant="destructive">Apagar rascunho</Button>}
                title={`Apagar o rascunho de ${animal.name}?`}
                description="As fotos e os dados são apagados e não voltam."
                confirmLabel="Apagar"
                loadingLabel="Apagando…"
                destructive
                onConfirm={async () => {
                  await apiVoid(path, { method: "DELETE" });
                  toast.success("Rascunho apagado.");
                  router.replace(`/${slug}/animais`);
                }}
              />
              <Button
                loading={submit.busy && "Enviando…"}
                onClick={() =>
                  submit.run(async () => {
                    await write("/submit", { method: "POST" });
                    toast.success("Enviado para análise.");
                  })
                }
              >
                Enviar para análise
              </Button>
            </>
          )
        }
      >
        <div>
          <Badge tone={PUBLICATION[animal.publication].tone}>
            {PUBLICATION[animal.publication].label}
          </Badge>
        </div>
      </PageHeader>

      {submit.error && <Alert tone="danger" title={errorText(submit.error)} />}
      {draft && animal.return_reason && (
        <Alert tone="warning" title="Devolvido pela coordenação">
          <p>Motivo: {animal.return_reason}</p>
        </Alert>
      )}
      {animal.publication === "published" && !coordinator && (
        <Alert tone="warning" title="Editar tira este animal do catálogo.">
          <p>
            Qualquer mudança em texto ou foto volta para análise, até a coordenação publicar de
            novo.
          </p>
        </Alert>
      )}

      <PhotoGrid
        animal={animal}
        onUpload={(file) => {
          const body = new FormData();
          body.set("photo", file);
          return write("/photos", { method: "POST", body });
        }}
        onRemove={(photoId) => write(`/photos/${photoId}`, { method: "DELETE" })}
      />

      <AnimalForm
        animal={animal}
        submitLabel="Salvar"
        onSubmit={async (input) => {
          await write("", { method: "PATCH", body: input });
          toast.success("Dados salvos.");
        }}
      />

      <Card>
        <h2 className="font-semibold">Status</h2>
        {statusAction.error && <Alert tone="danger" title={errorText(statusAction.error)} />}
        <Field label="Status do animal">
          {(control) => (
            <Select
              {...control}
              value={status}
              onChange={(e) => setStatus(e.target.value as Animal["status"])}
            >
              {Object.entries(ANIMAL_STATUS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Button
          variant="secondary"
          className="justify-self-start"
          loading={statusAction.busy && "Atualizando…"}
          onClick={() =>
            statusAction.run(async () => {
              await write("/status", { method: "PUT", body: { status } });
              toast.success("Status atualizado.");
            })
          }
        >
          Atualizar status
        </Button>
      </Card>
    </>
  );
}
