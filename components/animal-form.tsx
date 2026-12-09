"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import type { Animal } from "@/lib/api/schemas";
import { ESPECIE, PORTE, SEXO } from "@/lib/labels";

export type AnimalInput = {
  nome: string;
  especie: string;
  sexo: string;
  porte: string;
  idade_aproximada: string | null;
  historia: string | null;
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
    const text = (name: string) => String(data.get(name) ?? "").trim();

    setMissingName(!text("nome"));
    if (!text("nome")) {
      form.querySelector<HTMLInputElement>("[name=nome]")?.focus();
      return;
    }

    await action.run(() =>
      onSubmit({
        nome: text("nome"),
        especie: text("especie"),
        sexo: text("sexo"),
        porte: text("porte"),
        idade_aproximada: text("idade_aproximada") || null,
        historia: text("historia") || null,
      }),
    );
  }

  const error = (field: string) => action.error?.fieldError(field);
  const nameError = missingName ? "Informe o nome." : error("nome");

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
            <Input {...control} name="nome" maxLength={80} required defaultValue={animal?.nome} />
          )}
        </Field>
        <Field label="Espécie" error={error("especie")}>
          {(control) => (
            <Select {...control} name="especie" defaultValue={animal?.especie ?? "cao"}>
              {options(ESPECIE)}
            </Select>
          )}
        </Field>
        <Field label="Sexo" error={error("sexo")}>
          {(control) => (
            <Select {...control} name="sexo" defaultValue={animal?.sexo ?? "macho"}>
              {options(SEXO)}
            </Select>
          )}
        </Field>
        <Field label="Porte" error={error("porte")}>
          {(control) => (
            <Select {...control} name="porte" defaultValue={animal?.porte ?? "medio"}>
              {options(PORTE)}
            </Select>
          )}
        </Field>
        <Field label="Idade aproximada (opcional)" error={error("idade_aproximada")}>
          {(control) => (
            <Input
              {...control}
              name="idade_aproximada"
              maxLength={40}
              defaultValue={animal?.idade_aproximada ?? ""}
            />
          )}
        </Field>
      </div>
      <Field label="História (opcional)" help="Até 3000 caracteres." error={error("historia")}>
        {(control) => (
          <Textarea
            {...control}
            name="historia"
            maxLength={3000}
            defaultValue={animal?.historia ?? ""}
          />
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
