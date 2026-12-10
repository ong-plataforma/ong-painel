"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import type { Animal, AnimalSex, AnimalSize, AnimalSpecies } from "@/lib/api/schemas";
import { SEX, SIZE, SPECIES } from "@/lib/labels";

export type AnimalInput = {
  name: string;
  species: AnimalSpecies;
  sex: AnimalSex;
  size: AnimalSize;
  approximate_age: string | null;
  story: string | null;
};

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

export function AnimalForm({
  animal,
  submitLabel,
  variant = "secondary",
  onSubmit,
}: {
  animal?: Animal;
  submitLabel: string;
  variant?: "primary" | "secondary";
  onSubmit: (input: AnimalInput) => Promise<unknown>;
}) {
  const action = useAction();
  const [missingName, setMissingName] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (field: string) => String(data.get(field) ?? "").trim();

    setMissingName(!text("name"));
    if (!text("name")) {
      form.querySelector<HTMLInputElement>("[name=name]")?.focus();
      return;
    }

    await action.run(() =>
      onSubmit({
        name: text("name"),
        species: text("species") as AnimalSpecies,
        sex: text("sex") as AnimalSex,
        size: text("size") as AnimalSize,
        approximate_age: text("approximate_age") || null,
        story: text("story") || null,
      }),
    );
  }

  const error = (field: string) => action.error?.fieldError(field);
  const nameError = missingName ? "Informe o nome." : error("name");

  return (
    <form method="post" noValidate onSubmit={submit} className={cardClass}>
      <h2 className="font-semibold">Dados</h2>
      {(action.error || missingName) && (
        <Alert
          tone="danger"
          title={
            missingName || action.error?.status === 422
              ? "Confira os campos marcados."
              : errorText(action.error!)
          }
        />
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Nome" error={nameError}>
          {(control) => (
            <Input {...control} name="name" maxLength={80} required defaultValue={animal?.name} />
          )}
        </Field>
        <Field label="Espécie" error={error("species")}>
          {(control) => (
            <Select {...control} name="species" defaultValue={animal?.species ?? "dog"}>
              {options(SPECIES)}
            </Select>
          )}
        </Field>
        <Field label="Sexo" error={error("sex")}>
          {(control) => (
            <Select {...control} name="sex" defaultValue={animal?.sex ?? "male"}>
              {options(SEX)}
            </Select>
          )}
        </Field>
        <Field label="Porte" error={error("size")}>
          {(control) => (
            <Select {...control} name="size" defaultValue={animal?.size ?? "medium"}>
              {options(SIZE)}
            </Select>
          )}
        </Field>
        <Field label="Idade aproximada (opcional)" error={error("approximate_age")}>
          {(control) => (
            <Input
              {...control}
              name="approximate_age"
              maxLength={40}
              defaultValue={animal?.approximate_age ?? ""}
            />
          )}
        </Field>
      </div>
      <Field label="História (opcional)" help="Até 3000 caracteres." error={error("story")}>
        {(control) => (
          <Textarea {...control} name="story" maxLength={3000} defaultValue={animal?.story ?? ""} />
        )}
      </Field>
      <Button
        type="submit"
        variant={variant}
        className="justify-self-start"
        loading={action.busy && "Salvando…"}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
