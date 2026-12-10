"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimalThumb } from "@/components/animal-photo";
import { DataList } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { useList } from "@/lib/api/list";
import { animalSchema } from "@/lib/api/schemas";
import { ANIMAL_STATUS, animalSummary, PUBLICATION } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

export default function AnimalsPage() {
  const { slug } = useOng();
  const [filters, setFilters] = useState({ publication: "", status: "" });
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  const filtered = query.size > 0;
  const list = useList(`/ongs/${slug}/animals${filtered ? `?${query}` : ""}`, animalSchema);
  const newHref = `/${slug}/animais/novo`;

  return (
    <>
      <PageHeader
        title="Animais"
        actions={
          <Link href={newHref} className={buttonVariants()}>
            Cadastrar animal
          </Link>
        }
      />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Publicação">
          {(control) => (
            <Select
              {...control}
              value={filters.publication}
              onChange={(e) => setFilters({ ...filters, publication: e.target.value })}
            >
              <option value="">Todas</option>
              {Object.entries(PUBLICATION).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Status">
          {(control) => (
            <Select
              {...control}
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">Todos</option>
              {Object.entries(ANIMAL_STATUS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <DataList
        list={list}
        loadingLabel="Carregando animais"
        errorTitle="Não foi possível carregar os animais."
        empty={
          <Card className="justify-items-center px-4 py-12 text-center">
            {filtered ? (
              <>
                <p>Nenhum animal com esses filtros.</p>
                <Button
                  variant="secondary"
                  onClick={() => setFilters({ publication: "", status: "" })}
                >
                  Limpar filtros
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Nenhum animal cadastrado</h2>
                <p className="text-muted">
                  O cadastro começa como rascunho e só aparece no catálogo depois da análise.
                </p>
                <Link href={newHref} className={buttonVariants({ variant: "secondary" })}>
                  Cadastrar o primeiro
                </Link>
              </>
            )}
          </Card>
        }
      >
        {(animal) => (
          <div className="flex flex-wrap items-center gap-3 rounded-box border border-border bg-surface px-4 py-3">
            <AnimalThumb url={animal.photos[0]?.url} name={animal.name} />
            <div className="min-w-0 flex-[1_1_12rem] break-words">
              <strong>{animal.name}</strong>
              <div className="text-sm text-muted">{animalSummary(animal)}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={PUBLICATION[animal.publication].tone}>
                {PUBLICATION[animal.publication].label}
              </Badge>
              <Badge>{ANIMAL_STATUS[animal.status]}</Badge>
              <Link
                href={`/${slug}/animais/${animal.id}`}
                className={buttonVariants({ variant: "secondary" })}
              >
                Abrir<span className="sr-only"> {animal.name}</span>
              </Link>
            </div>
          </div>
        )}
      </DataList>
    </>
  );
}
