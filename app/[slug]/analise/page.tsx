"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimalThumb } from "@/components/animal-photo";
import { DataList } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, ApiError } from "@/lib/api/client";
import { useList } from "@/lib/api/list";
import { animalSchema, envelope, type Animal } from "@/lib/api/schemas";
import { animalSummary } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

export default function ReviewPage() {
  const { slug } = useOng();
  const list = useList(`/ongs/${slug}/animals?publicacao=analise`, animalSchema);
  const [done, setDone] = useState<string | null>(null);
  const [stale, setStale] = useState(false);

  /** Publicar ou devolver; um 409 significa que outra pessoa já decidiu. */
  async function decide(animal: Animal, verb: "publish" | "return", motivo?: string) {
    setDone(null);
    setStale(false);
    try {
      await api(`/ongs/${slug}/animals/${animal.id}/${verb}`, envelope(animalSchema), {
        method: "POST",
        body: motivo ? { motivo } : undefined,
      });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 409)) throw error;
      setStale(true);
      return;
    }
    const female = animal.sexo === "femea";
    setDone(
      verb === "publish"
        ? `${animal.nome} foi ${female ? "publicada" : "publicado"}${
            animal.status === "adotado" ? "." : " e já aparece no catálogo."
          }`
        : `${animal.nome} voltou para rascunho, com o motivo.`,
    );
    await list.reload();
  }

  return (
    <>
      <PageHeader title="Em análise" />
      {done && <Alert tone="success" title={done} />}
      {stale && (
        <Alert tone="danger" title="Este animal não está mais em análise.">
          <p>Outra pessoa pode ter publicado ou devolvido.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setStale(false);
              void list.reload();
            }}
          >
            Atualizar a lista
          </Button>
        </Alert>
      )}
      <DataList
        list={list}
        loadingLabel="Carregando animais em análise"
        errorTitle="Não foi possível carregar a análise."
        empty={
          <Card className="justify-items-center px-4 py-12 text-center">
            <h2 className="text-xl font-semibold">Nada para analisar</h2>
            <p className="text-muted">Os animais enviados pela equipe aparecem aqui.</p>
          </Card>
        }
      >
        {(animal) => <ReviewCard animal={animal} slug={slug} decide={decide} />}
      </DataList>
    </>
  );
}

function ReviewCard({
  animal,
  slug,
  decide,
}: {
  animal: Animal;
  slug: string;
  decide: (animal: Animal, verb: "publish" | "return", motivo?: string) => Promise<void>;
}) {
  const publish = useAction();
  const [motivo, setMotivo] = useState("");
  const [missing, setMissing] = useState(false);
  const photos = animal.fotos.length === 1 ? "1 foto" : `${animal.fotos.length} fotos`;

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <AnimalThumb url={animal.fotos[0]?.url} nome={animal.nome} />
        <div className="min-w-0 flex-[1_1_12rem] break-words">
          <h2 className="font-semibold">{animal.nome}</h2>
          <div className="text-sm text-muted">
            {animalSummary(animal)} · {photos}
          </div>
        </div>
      </div>
      {animal.historia && <p className="max-w-[70ch] break-words">{animal.historia}</p>}
      {publish.error && <Alert tone="danger" title={errorText(publish.error)} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          loading={publish.busy && "Publicando…"}
          onClick={() => publish.run(() => decide(animal, "publish"))}
        >
          Publicar<span className="sr-only"> {animal.nome}</span>
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="secondary">
              Devolver<span className="sr-only"> {animal.nome}</span>
            </Button>
          }
          title={`Devolver ${animal.nome}`}
          description="Quem cadastrou vê o motivo no formulário."
          confirmLabel="Devolver"
          loadingLabel="Devolvendo…"
          validate={() => {
            setMissing(!motivo.trim());
            return Boolean(motivo.trim());
          }}
          onConfirm={() => decide(animal, "return", motivo.trim())}
        >
          <Field
            label="Motivo"
            help="Obrigatório, até 500 caracteres."
            error={missing ? "Escreva o motivo." : undefined}
          >
            {(control) => (
              <Textarea
                {...control}
                maxLength={500}
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setMissing(false);
                }}
              />
            )}
          </Field>
        </ConfirmDialog>
        <Link href={`/${slug}/animais/${animal.id}`} className="py-2 text-sm underline">
          Ver cadastro completo<span className="sr-only"> de {animal.nome}</span>
        </Link>
      </div>
    </Card>
  );
}
