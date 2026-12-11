"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { Loading } from "@/components/ui/skeleton";
import { useCursorPages } from "@/lib/api/list";
import { adoptionRequestPageSchema, type AdoptionRequestStatus } from "@/lib/api/schemas";
import { timeAgo } from "@/lib/format";
import { ADOPTION_REQUEST_STATUS } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

export default function QueuePage() {
  const { slug } = useOng();
  const [status, setStatus] = useState<AdoptionRequestStatus | "">("");
  const list = useCursorPages(
    `/ongs/${slug}/adoption-requests${status ? `?status=${status}` : ""}`,
    adoptionRequestPageSchema,
  );
  const items = list.data?.data;

  return (
    <>
      <PageHeader title="Interessados">
        <p className="text-muted">Pedidos de adoção, do mais antigo para o mais novo.</p>
      </PageHeader>
      <Field label="Situação" className="sm:max-w-70">
        {(control) => (
          <Select
            {...control}
            value={status}
            onChange={(e) => setStatus(e.target.value as AdoptionRequestStatus | "")}
          >
            <option value="">Todas</option>
            {Object.entries(ADOPTION_REQUEST_STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {Boolean(list.error) && (
        <ErrorState title="Não foi possível carregar os pedidos." onRetry={list.reload} />
      )}
      {!items ? (
        !list.error && <Loading label="Carregando os pedidos" rows={5} />
      ) : items.length === 0 && !list.previous ? (
        <Card className="justify-items-center px-4 py-12 text-center">
          <h2 className="text-xl font-semibold">
            {status ? "Nenhum pedido nesta situação" : "Nenhum pedido ainda"}
          </h2>
          <p className="text-muted">
            {status
              ? "Escolha outra situação no filtro."
              : "Os pedidos feitos no catálogo aparecem aqui."}
          </p>
        </Card>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4">
            {items.map((request) => (
              <li key={request.id}>
                {/* Só o id vai na URL: nome e telefone nunca. */}
                <Link
                  href={`/${slug}/interessados/${request.id}`}
                  className="grid min-w-0 justify-items-start gap-1 rounded-box border border-border bg-surface p-3 break-words hover:bg-neutral-soft"
                >
                  <span className="max-w-full text-sm font-medium">{request.name}</span>
                  <span className="max-w-full text-xs text-muted">
                    Quer adotar {request.animal_name} · {timeAgo(request.created_at)}
                  </span>
                  <Badge tone={ADOPTION_REQUEST_STATUS[request.status].tone} dot>
                    {ADOPTION_REQUEST_STATUS[request.status].label}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            // Só com a página da chave atual: enquanto a próxima carrega ou falha, não há resumo.
            summary={
              !list.settled || !list.data
                ? ""
                : list.data.data.length
                  ? `${list.offset + 1} a ${list.offset + list.data.data.length} de ${list.data.total} pedidos`
                  : "Nenhum pedido nesta página"
            }
            previous={list.previous}
            next={list.next}
          />
        </>
      )}
    </>
  );
}
