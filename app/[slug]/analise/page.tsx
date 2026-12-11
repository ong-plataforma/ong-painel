"use client";

import Link from "next/link";
import { AnimalThumb } from "@/components/animal-photo";
import { DataList } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useList } from "@/lib/api/list";
import { animalSchema } from "@/lib/api/schemas";
import { PUBLICATION, SPECIES } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

export default function ReviewListPage() {
  const { slug } = useOng();
  const list = useList(`/ongs/${slug}/animals?publication=review`, animalSchema);

  return (
    <>
      <PageHeader title="Análise">
        <p className="text-muted">Animais aguardando publicação.</p>
      </PageHeader>
      <DataList
        list={list}
        loadingLabel="Carregando animais em análise"
        errorTitle="Não foi possível carregar a análise."
        empty={
          <Card className="justify-items-center px-4 py-12 text-center">
            <h2 className="text-xl font-semibold">Nenhum animal em análise</h2>
            <p className="text-muted">Os animais enviados aparecem aqui.</p>
          </Card>
        }
      >
        {(animal) => (
          <Link
            href={`/${slug}/analise/${animal.id}`}
            className="flex items-center gap-3 rounded-box border border-border bg-surface p-3 hover:bg-neutral-soft"
          >
            <AnimalThumb photo={animal.photos[0]} name={animal.name} />
            <span className="grid min-w-0 justify-items-start gap-1 break-words">
              <span className="max-w-full font-medium">{animal.name}</span>
              <span className="text-xs text-muted">
                {[SPECIES[animal.species], animal.approximate_age].filter(Boolean).join(" · ")}
              </span>
              <Badge tone={PUBLICATION.review.tone}>{PUBLICATION.review.label}</Badge>
            </span>
          </Link>
        )}
      </DataList>
    </>
  );
}
