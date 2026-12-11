"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimalThumb } from "@/components/animal-photo";
import { DataList } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { useList } from "@/lib/api/list";
import { animalSchema } from "@/lib/api/schemas";
import { ANIMAL_STATUS, animalSummary, PUBLICATION, SPECIES } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const NO_FILTERS = { status: "", species: "" };

export default function AnimalsPage() {
  const { slug } = useOng();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);

  // Busca depois de uma pausa na digitação, não a cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Texto, e não `query.size`: o Safari 16 não tem essa propriedade.
  const query = new URLSearchParams(
    Object.entries({ search: term, ...filters }).filter(([, value]) => value),
  ).toString();
  const filtered = query !== "";
  const list = useList(`/ongs/${slug}/animals${filtered ? `?${query}` : ""}`, animalSchema);
  const newHref = `/${slug}/animais/novo`;

  const select = (
    label: string,
    key: keyof typeof NO_FILTERS,
    all: string,
    values: Record<string, string>,
  ) => (
    <Field label={label}>
      {(control) => (
        <Select
          {...control}
          value={filters[key]}
          onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
        >
          <option value="">{all}</option>
          {Object.entries(values).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );

  return (
    <>
      <PageHeader
        title="Animais"
        actions={
          <Link href={newHref} className={buttonVariants()}>
            Novo animal
          </Link>
        }
      >
        <p className="text-muted">Cadastre, publique e acompanhe os animais da ONG.</p>
      </PageHeader>
      <div role="search" className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <Field label="Buscar por nome">
          {(control) => (
            <Input
              {...control}
              type="search"
              maxLength={80}
              placeholder="Nome do animal"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
        </Field>
        {select("Status", "status", "Todos", ANIMAL_STATUS)}
        {select("Espécie", "species", "Todas", SPECIES)}
      </div>
      <DataList
        list={list}
        loadingLabel="Carregando animais"
        errorTitle="Não foi possível carregar os animais."
        empty={
          <Card className="justify-items-center px-4 py-12 text-center">
            {filtered ? (
              <>
                <h2 className="text-xl font-semibold">Nenhum animal encontrado</h2>
                <p className="text-muted">Ajuste a busca ou os filtros.</p>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setTerm("");
                    setFilters(NO_FILTERS);
                  }}
                >
                  Limpar filtros
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Nenhum animal cadastrado</h2>
                <p className="text-muted">Cadastre o primeiro animal para começar.</p>
                <Link href={newHref} className={buttonVariants({ variant: "secondary" })}>
                  Novo animal
                </Link>
              </>
            )}
          </Card>
        }
      >
        {(animal) => (
          <div className="flex flex-wrap items-center gap-3 rounded-box border border-border bg-surface px-4 py-3">
            <AnimalThumb photo={animal.photos[0]} name={animal.name} />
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
