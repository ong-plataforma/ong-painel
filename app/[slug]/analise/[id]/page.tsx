"use client";

import { Check, Undo2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AnimalPending } from "@/components/animal-pending";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, ApiError, isAnimalChanged } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { animalSchema, envelope, type Animal } from "@/lib/api/schemas";
import { ANIMAL_STATUS, PUBLICATION, SEX, SIZE, SPECIES } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const schema = envelope(animalSchema);

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { slug } = useOng();
  const path = `/ongs/${slug}/animals/${encodeURIComponent(id)}`;
  const { data: animal, error, mutate } = useApi(path, schema);
  const back = { href: `/${slug}/analise`, label: "Análise" };

  if (!animal || (error instanceof ApiError && error.status === 404)) {
    return <AnimalPending error={error} back={back} onRetry={() => mutate()} />;
  }

  return (
    <Review
      key={animal.id}
      animal={animal}
      path={path}
      back={back}
      onChange={(next) => mutate(next, { revalidate: false })}
      onReload={() => mutate()}
    />
  );
}

function Review({
  animal,
  path,
  back,
  onChange,
  onReload,
}: {
  animal: Animal;
  path: string;
  back: { href: string; label: string };
  onChange: (animal: Animal) => void;
  onReload: () => Promise<unknown>;
}) {
  const publish = useAction();
  const sendBack = useAction();
  // A conferência vale para uma versão: se o animal mudar, a caixa desmarca sozinha.
  const [checkedVersion, setCheckedVersion] = useState<string | null>(null);
  const checked = checkedVersion === animal.version;
  const outdated = checkedVersion !== null && !checked;
  const [changed, setChanged] = useState(false);
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);
  const [decided, setDecided] = useState<"published" | "returned" | null>(null);

  async function decide(verb: "publish" | "return", body: Record<string, unknown>) {
    setChanged(false);
    try {
      const next = await api(`${path}/${verb}`, schema, { method: "POST", body });
      setDecided(verb === "publish" ? "published" : "returned");
      onChange(next);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 409)) throw error;
      setCheckedVersion(null);
      setChanged(isAnimalChanged(error));
      // Sem o aviso de "mudou", a situação recarregada explica o que houve.
      await onReload();
    }
  }

  function returnAnimal() {
    setMissing(!reason.trim());
    if (!reason.trim()) return;
    publish.reset();
    void sendBack.run(() => decide("return", { reason: reason.trim() }));
  }

  const open = animal.publication === "review";
  const error = publish.error ?? sendBack.error;
  const end = animal.sex === "female" ? "a" : "o";
  // `null` é "não informado" e não aparece.
  const health = (
    [
      [animal.neutered, "castrad"],
      [animal.vaccinated, "vacinad"],
    ] as const
  )
    .filter(([value]) => value !== null)
    .map(([value, word]) => `${value ? "" : "não "}${word}${end}`);

  return (
    <>
      <PageHeader title={animal.name} back={back}>
        <div>
          <Badge tone={PUBLICATION[animal.publication].tone}>
            {PUBLICATION[animal.publication].label}
          </Badge>
        </div>
        <p className="text-muted">Confira os dados e as fotos antes de publicar.</p>
      </PageHeader>

      {decided === "published" && (
        <Alert tone="success" title="Animal publicado">
          {animal.status !== "adopted" && <p>Ele já aparece no catálogo.</p>}
        </Alert>
      )}
      {decided === "returned" && (
        <Alert tone="success" title="Animal devolvido">
          <p>Voltou para rascunho, com o motivo.</p>
        </Alert>
      )}
      {open && (changed || outdated) && (
        <Alert tone="warning" title="O animal mudou">
          <p>Confira de novo antes de publicar.</p>
        </Alert>
      )}
      {!open && !decided && (
        <Alert tone="danger" title="Este animal já não está em análise">
          <p>Outra pessoa publicou ou devolveu antes.</p>
        </Alert>
      )}

      <Card>
        <h2 className="text-lg font-semibold">Dados</h2>
        <div className="grid gap-4 break-words whitespace-pre-line text-muted">
          <p>
            Espécie: {SPECIES[animal.species]} · Sexo: {SEX[animal.sex]} · Porte:{" "}
            {SIZE[animal.size]}
          </p>
          <p>
            Idade aproximada: {animal.approximate_age ?? "não informada"} · Status:{" "}
            {ANIMAL_STATUS[animal.status]}
          </p>
          <p>
            Saúde: {health.join(", ") || "não informada"} · Necessidades especiais:{" "}
            {animal.special_needs ?? "não informadas"}
          </p>
          <p>Temperamento: {animal.temperament ?? "não informado"}</p>
          <p>História: {animal.story ?? "não informada"}</p>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Fotos</h2>
        {animal.photos.length === 0 ? (
          <p className="text-muted">Nenhuma foto.</p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {animal.photos.map((photo, index) => (
              <li key={photo.id} className="grid w-28 min-w-0 content-start gap-1">
                <img
                  src={photo.url}
                  alt={photo.alt ?? `Foto ${index + 1} de ${animal.name}`}
                  className="aspect-4/3 w-full rounded-lg object-cover"
                />
                {/* UC012 passo 2: a coordenação confere o texto alternativo e a capa. */}
                <p className="text-xs break-words text-muted">
                  {photo.is_cover && "Capa · "}
                  {photo.alt ?? "Sem texto alternativo"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {open && (
        <>
          <Card>
            <h2 className="text-lg font-semibold">Decisão</h2>
            <Checkbox
              label="Conferi os dados e as fotos"
              checked={checked}
              onChange={(e) => setCheckedVersion(e.target.checked ? animal.version : null)}
            />
            <Field
              label="Motivo da devolução"
              help="Quem edita o animal vê este texto."
              error={
                missing
                  ? "Erro: escreva o motivo da devolução"
                  : sendBack.error?.fieldError("reason")
              }
            >
              {(control) => (
                <Textarea
                  {...control}
                  maxLength={500}
                  placeholder="Preencha só para devolver"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setMissing(false);
                  }}
                />
              )}
            </Field>
          </Card>
          {error && <Alert tone="danger" title={errorText(error)} />}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end sm:gap-2">
            <Button
              variant="secondary"
              disabled={publish.busy}
              loading={sendBack.busy && "Devolvendo…"}
              onClick={returnAnimal}
            >
              <Undo2 aria-hidden="true" size={16} />
              Devolver
            </Button>
            <Button
              disabled={!checked || sendBack.busy}
              loading={publish.busy && "Publicando…"}
              onClick={() => {
                sendBack.reset();
                void publish.run(() =>
                  decide("publish", { review_checked: true, version: animal.version }),
                );
              }}
            >
              <Check aria-hidden="true" size={16} />
              Publicar
            </Button>
          </div>
        </>
      )}
    </>
  );
}
