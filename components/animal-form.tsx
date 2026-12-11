"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { failureText, useAction } from "@/lib/action";
import type { Animal, AnimalSex, AnimalSize, AnimalSpecies, AnimalStatus } from "@/lib/api/schemas";
import { ANIMAL_STATUS, SEX, SIZE, SPECIES } from "@/lib/labels";

export type AnimalInput = {
  name: string;
  species: AnimalSpecies;
  sex: AnimalSex;
  size: AnimalSize;
  approximate_age: string | null;
  story: string | null;
  neutered: boolean | null;
  vaccinated: boolean | null;
  special_needs: string | null;
  temperament: string | null;
};

export type AnimalChanges = {
  input: AnimalInput;
  /** A API grava o status em rota própria. */
  status: AnimalStatus;
  /** Só os textos alternativos que mudaram. */
  alts: { photoId: string; alt: string | null }[];
};

const REQUIRED = {
  name: "Erro: informe o nome",
  species: "Erro: escolha a espécie",
  sex: "Erro: escolha o sexo",
  size: "Erro: escolha o porte",
};
const REQUIRED_NAMES = { name: "nome", species: "espécie", sex: "sexo", size: "porte" };

/** "Nome e espécie são obrigatórios." */
function requiredSummary(fields: string[]) {
  const names = fields.map((field) => REQUIRED_NAMES[field as keyof typeof REQUIRED_NAMES]);
  const text = new Intl.ListFormat("pt-BR").format(names);
  const verb = names.length > 1 ? "são obrigatórios" : "é obrigatório";
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} ${verb}.`;
}

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

/**
 * Caixa desmarcada só vira `false` se antes era `true`: "não informado" (`null`)
 * continua assim, e salvar sem mudar nada não manda o animal de volta à análise.
 */
const flag = (checked: boolean, before: boolean | null) =>
  checked || (before === true ? false : before);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Um formulário só para dados, saúde, personalidade e fotos, com um Salvar. */
export function AnimalForm({
  animal,
  photos,
  notice,
  actions,
  cancelHref,
  onSubmit,
}: {
  animal?: Animal;
  /** Conteúdo da seção Fotos. */
  photos: React.ReactNode;
  /** Aviso logo acima dos botões. */
  notice?: React.ReactNode;
  /** Botões entre Cancelar e Salvar; `dirty` diz se há mudança não salva. */
  actions?: (dirty: boolean) => React.ReactNode;
  cancelHref: string;
  onSubmit: (changes: AnimalChanges) => Promise<unknown>;
}) {
  const action = useAction();
  const [missing, setMissing] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (field: string) => String(data.get(field) ?? "").trim();

    const empty = Object.keys(REQUIRED).filter((field) => !text(field));
    setMissing(empty);
    if (empty.length) {
      form.querySelector<HTMLElement>(`[name=${empty[0]}]`)?.focus();
      return;
    }

    await action.run(async () => {
      await onSubmit({
        input: {
          name: text("name"),
          species: text("species") as AnimalSpecies,
          sex: text("sex") as AnimalSex,
          size: text("size") as AnimalSize,
          approximate_age: text("approximate_age") || null,
          story: text("story") || null,
          neutered: flag(data.has("neutered"), animal?.neutered ?? null),
          vaccinated: flag(data.has("vaccinated"), animal?.vaccinated ?? null),
          special_needs: text("special_needs") || null,
          temperament: text("temperament") || null,
        },
        status: text("status") as AnimalStatus,
        alts: (animal?.photos ?? [])
          .map((photo) => ({
            photoId: photo.id,
            before: photo.alt,
            alt: text(`alt:${photo.id}`) || null,
          }))
          .filter(({ alt, before }) => alt !== before)
          .map(({ photoId, alt }) => ({ photoId, alt })),
      });
      setDirty(false);
    });
  }

  const error = (field: keyof AnimalInput) =>
    missing.includes(field)
      ? REQUIRED[field as keyof typeof REQUIRED]
      : action.error?.fieldError(field);
  const invalid = missing.length > 0 || action.error?.status === 422;

  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      // O seletor de fotos fica dentro do formulário, mas a foto é gravada na hora.
      onChange={(event) =>
        (event.target as Element).getAttribute("type") !== "file" && setDirty(true)
      }
      className="grid max-w-220 grid-cols-1 gap-6"
    >
      {invalid && (
        <Alert tone="danger" title="Corrija os campos destacados">
          {missing.length > 0 && <p>{requiredSummary(missing)}</p>}
          {action.error?.fieldError("alt") && <p>{action.error.fieldError("alt")}</p>}
        </Alert>
      )}

      <Section title="Dados básicos">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nome (obrigatório)" error={error("name")}>
            {(control) => (
              <Input
                {...control}
                name="name"
                maxLength={80}
                required
                placeholder="Nome do animal"
                defaultValue={animal?.name}
              />
            )}
          </Field>
          <Field label="Espécie (obrigatório)" error={error("species")}>
            {(control) => (
              <Select {...control} name="species" required defaultValue={animal?.species ?? ""}>
                <option value="">Selecione</option>
                {options(SPECIES)}
              </Select>
            )}
          </Field>
          <Field label="Sexo" error={error("sex")}>
            {(control) => (
              <Select {...control} name="sex" required defaultValue={animal?.sex ?? ""}>
                <option value="">Selecione</option>
                {options(SEX)}
              </Select>
            )}
          </Field>
          <Field label="Porte" error={error("size")}>
            {(control) => (
              <Select {...control} name="size" required defaultValue={animal?.size ?? ""}>
                <option value="">Selecione</option>
                {options(SIZE)}
              </Select>
            )}
          </Field>
          <Field label="Idade aproximada" error={error("approximate_age")}>
            {(control) => (
              <Input
                {...control}
                name="approximate_age"
                maxLength={40}
                placeholder="Ex.: 2 anos"
                defaultValue={animal?.approximate_age ?? ""}
              />
            )}
          </Field>
          <Field label="Status">
            {(control) => (
              <Select {...control} name="status" defaultValue={animal?.status ?? "available"}>
                {options(ANIMAL_STATUS)}
              </Select>
            )}
          </Field>
        </div>
      </Section>

      <Section title="Saúde">
        <div className="grid gap-4 md:grid-cols-2">
          <Checkbox label="Castrado" name="neutered" defaultChecked={animal?.neutered === true} />
          <Checkbox
            label="Vacinado"
            name="vaccinated"
            defaultChecked={animal?.vaccinated === true}
          />
        </div>
        <Field label="Necessidades especiais" error={error("special_needs")}>
          {(control) => (
            <Textarea
              {...control}
              name="special_needs"
              maxLength={1000}
              placeholder="Medicação, dieta ou cuidados"
              defaultValue={animal?.special_needs ?? ""}
            />
          )}
        </Field>
      </Section>

      <Section title="Personalidade">
        <Field label="Temperamento e convívio" error={error("temperament")}>
          {(control) => (
            <Textarea
              {...control}
              name="temperament"
              maxLength={1000}
              placeholder="Como se comporta com pessoas, crianças e outros animais"
              defaultValue={animal?.temperament ?? ""}
            />
          )}
        </Field>
        <Field label="História" help="Até 3000 caracteres." error={error("story")}>
          {(control) => (
            <Textarea
              {...control}
              name="story"
              maxLength={3000}
              placeholder="Conte como o animal chegou à ONG"
              defaultValue={animal?.story ?? ""}
            />
          )}
        </Field>
      </Section>

      <Section title="Fotos">{photos}</Section>

      {notice}
      {action.error && !invalid && (
        <Alert tone="danger" title="Não foi possível salvar">
          <p>
            {failureText(action.error, "O animal e as fotos não foram gravados. Tente de novo.")}
          </p>
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-2">
        <Link href={cancelHref} className={buttonVariants({ variant: "secondary" })}>
          <X aria-hidden="true" size={16} />
          Cancelar
        </Link>
        {actions?.(dirty)}
        <Button type="submit" loading={action.busy && "Salvando…"}>
          <Check aria-hidden="true" size={16} />
          Salvar
        </Button>
      </div>
    </form>
  );
}
