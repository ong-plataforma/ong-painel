"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimalThumb } from "@/components/animal-photo";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Loading } from "@/components/ui/skeleton";
import { useCursorPages } from "@/lib/api/list";
import { animalPageSchema, type Animal } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { ANIMAL_STATUS, animalBadge, SPECIES } from "@/lib/labels";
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
  const list = useCursorPages(
    `/ongs/${slug}/animals${filtered ? `?${query}` : ""}`,
    animalPageSchema,
  );
  const animals = list.data?.data;
  const newHref = `/${slug}/animais/novo`;
  const newLink = (className?: string) => (
    <Link href={newHref} className={cn(buttonVariants(), className)}>
      <Plus aria-hidden="true" size={16} />
      Novo animal
    </Link>
  );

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
      <PageHeader title="Animais" actions={newLink("w-full sm:w-auto")}>
        <p className="text-muted">Cadastre, publique e acompanhe os animais da ONG.</p>
      </PageHeader>
      <div
        role="search"
        className="grid gap-4 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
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
      {Boolean(list.error) && (
        <ErrorState title="Não foi possível carregar os animais." onRetry={list.reload} />
      )}
      {!animals ? (
        !list.error && <Loading label="Carregando animais" rows={5} />
      ) : animals.length === 0 && !list.previous ? (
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
                <X aria-hidden="true" size={16} />
                Limpar filtros
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">Nenhum animal cadastrado</h2>
              <p className="text-muted">Cadastre o primeiro animal para começar.</p>
              {newLink()}
            </>
          )}
        </Card>
      ) : (
        <>
          <AnimalTable animals={animals} slug={slug} />
          <AnimalCards animals={animals} slug={slug} />
          <Pagination
            // Só com a página da chave atual: enquanto a próxima carrega ou falha, não há resumo.
            summary={
              !list.settled || !list.data
                ? ""
                : list.data.data.length
                  ? `${list.offset + 1} a ${list.offset + list.data.data.length} de ${list.data.total} animais`
                  : "Nenhum animal nesta página"
            }
            previous={list.previous}
            next={list.next}
          />
        </>
      )}
    </>
  );
}

function StatusBadge({ animal }: { animal: Animal }) {
  const { label, tone } = animalBadge(animal);
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

/** Do tablet para cima. A linha inteira abre o animal; pelo teclado, o nome é o link. */
function AnimalTable({ animals, slug }: { animals: Animal[]; slug: string }) {
  const router = useRouter();

  return (
    <div className="hidden overflow-x-auto rounded-box border border-border bg-surface md:block">
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-soft text-muted">
          <tr>
            {["Animal", "Espécie", "Status", "Idade"].map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cn("px-4 py-4 font-medium", !index && "w-full")}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {animals.map((animal) => {
            const href = `/${slug}/animais/${animal.id}`;
            return (
              <tr
                key={animal.id}
                className="cursor-pointer border-t border-border hover:bg-neutral-soft"
                onClick={(event) => {
                  // O link cuida do próprio clique (inclusive abrir em outra aba).
                  if (!(event.target as Element).closest("a")) router.push(href);
                }}
              >
                <td className="max-w-0 px-4 break-words">
                  <Link href={href} className="flex min-h-13 items-center">
                    {animal.name}
                  </Link>
                </td>
                <td className="px-4 whitespace-nowrap">{SPECIES[animal.species]}</td>
                <td className="px-4 whitespace-nowrap">
                  <StatusBadge animal={animal} />
                </td>
                <td className="px-4 whitespace-nowrap">
                  {animal.approximate_age ?? "Não informada"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** No telefone, um cartão por animal. */
function AnimalCards({ animals, slug }: { animals: Animal[]; slug: string }) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:hidden">
      {animals.map((animal) => (
        <li key={animal.id}>
          <Link
            href={`/${slug}/animais/${animal.id}`}
            className="flex items-center gap-3 rounded-box border border-border bg-surface p-3 hover:bg-neutral-soft"
          >
            <AnimalThumb photo={animal.photos[0]} name={animal.name} />
            <span className="grid min-w-0 justify-items-start gap-1 break-words">
              <span className="max-w-full text-sm font-medium">{animal.name}</span>
              <span className="text-xs text-muted">
                {[SPECIES[animal.species], animal.approximate_age].filter(Boolean).join(" · ")}
              </span>
              <StatusBadge animal={animal} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
