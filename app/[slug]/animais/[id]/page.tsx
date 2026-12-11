"use client";

import { Send } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import { AnimalForm, type AnimalChanges } from "@/components/animal-form";
import { AnimalPending } from "@/components/animal-pending";
import { PageHeader } from "@/components/page-header";
import { PhotoGrid } from "@/components/photo-grid";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorText, useAction } from "@/lib/action";
import { api, ApiError, apiVoid, isAnimalChanged } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { animalSchema, envelope, type Animal } from "@/lib/api/schemas";
import { PUBLICATION } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const schema = envelope(animalSchema);

export default function AnimalPage() {
  const { id } = useParams<{ id: string }>();
  const { slug, role } = useOng();
  const path = `/ongs/${slug}/animals/${encodeURIComponent(id)}`;
  const { data: animal, error, mutate } = useApi(path, schema);

  if (!animal || (error instanceof ApiError && error.status === 404)) {
    return (
      <AnimalPending
        error={error}
        back={{ href: `/${slug}/animais`, label: "Animais" }}
        onRetry={() => mutate()}
      />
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
  onStale: () => Promise<unknown>;
}) {
  const router = useRouter();
  const submit = useAction();
  // Muda a cada conflito no envio: o formulário remonta com o que está gravado agora.
  const [reloads, setReloads] = useState(0);
  // O motivo de o botão estar desabilitado vai para leitores de tela, sem texto visível.
  const reasonId = useId();
  const list = `/${slug}/animais`;
  const draft = animal.publication === "draft";

  /** Escrita que devolve o animal atualizado. Em conflito, recarrega o estado atual. */
  async function write(suffix: string, options: Parameters<typeof api>[2]) {
    try {
      onChange(await api(`${path}${suffix}`, schema, options));
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) await onStale();
      throw error;
    }
  }

  async function save({ input, status, alts }: AnimalChanges) {
    await write("", { method: "PATCH", body: input });
    if (status !== animal.status) await write("/status", { method: "PUT", body: { status } });
    for (const { photoId, alt } of alts) {
      await write(`/photos/${photoId}`, { method: "PATCH", body: { alt } });
    }
    toast.success("Dados salvos.");
  }

  return (
    <>
      <PageHeader
        title="Editar animal"
        back={{ href: list, label: "Animais" }}
        actions={
          draft && (
            <ConfirmDialog
              trigger={<Button variant="destructive">Apagar rascunho</Button>}
              title={`Apagar o rascunho de ${animal.name}?`}
              description="As fotos e os dados são apagados e não voltam."
              confirmLabel="Apagar"
              loadingLabel="Apagando…"
              destructive
              onConfirm={async () => {
                try {
                  await apiVoid(path, { method: "DELETE" });
                } catch (error) {
                  // Outra pessoa já enviou para análise: recarrega o estado atual.
                  if (error instanceof ApiError && error.status === 409) await onStale();
                  throw error;
                }
                toast.success("Rascunho apagado.");
                router.replace(list);
              }}
            />
          )
        }
      >
        <div>
          <Badge tone={PUBLICATION[animal.publication].tone}>
            {PUBLICATION[animal.publication].label}
          </Badge>
        </div>
        <p className="text-muted">
          Atualize os dados. Mudanças em animal publicado passam pela análise.
        </p>
      </PageHeader>

      {isAnimalChanged(submit.error) ? (
        <Alert tone="danger" title="Este animal mudou" className="max-w-220">
          <p>Outra pessoa alterou o cadastro. Confira os dados antes de enviar.</p>
        </Alert>
      ) : (
        submit.error && (
          <Alert tone="danger" title={errorText(submit.error)} className="max-w-220" />
        )
      )}
      {draft && animal.return_reason && (
        <Alert tone="warning" title="Devolvido pela coordenação" className="max-w-220">
          <p>{animal.return_reason}</p>
        </Alert>
      )}

      <AnimalForm
        key={reloads}
        animal={animal}
        cancelHref={list}
        onSubmit={save}
        notice={
          animal.publication === "published" &&
          !coordinator && (
            <Alert tone="warning" title="Salvar tira o animal do catálogo">
              <p>Ele volta a aparecer depois de uma nova análise.</p>
            </Alert>
          )
        }
        actions={(dirty) => (
          <>
            <Button
              variant="secondary"
              disabled={!draft || dirty}
              aria-describedby={dirty ? reasonId : undefined}
              loading={submit.busy && "Enviando…"}
              onClick={() =>
                submit.run(async () => {
                  try {
                    await write("/submit", { method: "POST", body: { version: animal.version } });
                  } catch (error) {
                    if (error instanceof ApiError && isAnimalChanged(error)) {
                      setReloads((n) => n + 1);
                    }
                    throw error;
                  }
                  toast.success("Enviado para análise.");
                })
              }
            >
              <Send aria-hidden="true" size={16} />
              Enviar para análise
            </Button>
            {dirty && (
              <span id={reasonId} className="sr-only">
                Salve as mudanças antes de enviar.
              </span>
            )}
          </>
        )}
        photos={
          <PhotoGrid
            animal={animal}
            onUpload={(file) => {
              const body = new FormData();
              body.set("photo", file);
              return write("/photos", { method: "POST", body });
            }}
            onCover={(photoId) =>
              write(`/photos/${photoId}`, { method: "PATCH", body: { is_cover: true } })
            }
            onRemove={(photoId) => write(`/photos/${photoId}`, { method: "DELETE" })}
          />
        }
      />
    </>
  );
}
