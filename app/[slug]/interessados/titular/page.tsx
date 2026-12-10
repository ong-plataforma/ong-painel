"use client";

import { useState } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, apiVoid } from "@/lib/api/client";
import { adoptionRequestSchema, envelope, type AdoptionRequest } from "@/lib/api/schemas";
import { digits, formatDate, formatPhone } from "@/lib/format";
import { ADOPTION_REQUEST_STATUS } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

// A exportação é a cópia do titular: guarda tudo o que a API devolver, inclusive
// quem é a controladora.
const exportSchema = z.looseObject({
  controller: z.string(),
  data: z.array(z.looseObject({ id: z.string() })),
});

function download(data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  // Sem telefone nem nome no arquivo.
  link.download = `interessado-${new Date().toLocaleDateString("sv-SE")}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function DataSubjectPage() {
  const { slug } = useOng();
  const base = `/ongs/${slug}/adoption-requests`;
  const search = useAction();
  const exportAction = useAction();
  const [phone, setPhone] = useState("");
  const [invalid, setInvalid] = useState(false);
  // Só em memória, fora do cache: é dado pessoal buscado para um atendimento.
  const [result, setResult] = useState<{ phone: string; items: AdoptionRequest[] } | null>(null);
  const [notice, setNotice] = useState<{ erased: boolean; failed: number; total: number } | null>(
    null,
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const valid = digits(phone).length >= 10 && digits(phone).length <= 13;
    setInvalid(!valid);
    setNotice(null);
    setResult(null);
    if (!valid) return;
    await search.run(async () => {
      const items = await api(`${base}/search`, envelope(z.array(adoptionRequestSchema)), {
        method: "POST",
        body: { phone },
      });
      setResult({ phone, items });
    });
  }

  /** Um DELETE por pedido; o que falhar continua na lista. */
  async function erase(items: AdoptionRequest[]) {
    const outcomes = await Promise.allSettled(
      items.map((item) => apiVoid(`${base}/${item.id}`, { method: "DELETE" })),
    );
    const erased = new Set(
      items.filter((_, i) => outcomes[i].status === "fulfilled").map((p) => p.id),
    );
    const remaining = result!.items.filter((item) => !erased.has(item.id));
    setResult({ ...result!, items: remaining });
    setNotice({
      erased: remaining.length === 0,
      failed: items.length - erased.size,
      total: items.length,
    });
  }

  const fieldError = invalid ? "Informe DDD e número." : search.error?.fieldError("phone");
  const items = result?.items ?? [];
  const count = (n: number) => (n === 1 ? "1 pedido" : `${n} pedidos`);

  return (
    <>
      <PageHeader
        title="Dados de um interessado"
        back={{ href: `/${slug}/interessados`, label: "Voltar para a fila" }}
      >
        <p className="text-muted">
          Atende pedidos de acesso e de exclusão (LGPD). A resposta ao titular tem prazo de 15 dias.
        </p>
      </PageHeader>

      <form method="post" noValidate onSubmit={submit} className={cardClass}>
        <Field label="Telefone com DDD" error={fieldError}>
          {(control) => (
            <Input
              {...control}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" className="justify-self-start" loading={search.busy && "Buscando…"}>
          Buscar
        </Button>
      </form>

      {search.error && !fieldError && <Alert tone="danger" title={errorText(search.error)} />}
      {notice?.erased && (
        <Alert tone="success" title="Os dados deste interessado foram apagados." />
      )}
      {notice && notice.failed > 0 && (
        <Alert
          tone="danger"
          title={`${notice.total - notice.failed} de ${count(notice.total)} apagados.`}
        >
          <p>O restante continua. Tente apagar de novo.</p>
          <Button variant="destructive" onClick={() => erase(items)}>
            Apagar o restante
          </Button>
        </Alert>
      )}

      {result && !notice?.erased && items.length === 0 && (
        <Card className="justify-items-center px-4 py-12 text-center">
          <p>Nenhum pedido com esse telefone nesta ONG.</p>
        </Card>
      )}

      {items.length > 0 && (
        <>
          <h2 className="font-semibold">
            {items.length === 1 ? "1 pedido encontrado" : `${items.length} pedidos encontrados`}
          </h2>
          <ul className="grid gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-box border border-border bg-surface px-4 py-3"
              >
                <div className="min-w-0 flex-[1_1_12rem] break-words">
                  <strong>{item.name}</strong>
                  <div className="text-sm text-muted">
                    {formatPhone(item.phone)} · {item.animal_name} · {formatDate(item.created_at)}
                  </div>
                </div>
                <Badge tone={ADOPTION_REQUEST_STATUS[item.status].tone}>
                  {ADOPTION_REQUEST_STATUS[item.status].label}
                </Badge>
                <ConfirmDialog
                  trigger={
                    <Button variant="destructive">
                      Apagar<span className="sr-only"> pedido sobre {item.animal_name}</span>
                    </Button>
                  }
                  title="Apagar este pedido?"
                  description="Nome, telefone e anotações são apagados e não voltam. Exporte antes, se o titular pediu uma cópia."
                  confirmLabel="Apagar pedido"
                  loadingLabel="Apagando…"
                  destructive
                  onConfirm={() => erase([item])}
                />
              </li>
            ))}
          </ul>
          {exportAction.error && <Alert tone="danger" title={errorText(exportAction.error)} />}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              loading={exportAction.busy && "Exportando…"}
              onClick={() =>
                exportAction.run(async () => {
                  download(
                    await api(`${base}/export`, exportSchema, {
                      method: "POST",
                      body: { phone: result!.phone },
                    }),
                  );
                })
              }
            >
              Exportar dados (JSON)
            </Button>
            {items.length > 1 && (
              <ConfirmDialog
                trigger={<Button variant="destructive">Apagar todos</Button>}
                title={`Apagar os ${count(items.length)}?`}
                description="Nome, telefone e anotações são apagados e não voltam. Exporte antes, se o titular pediu uma cópia."
                confirmLabel={`Apagar ${count(items.length)}`}
                loadingLabel="Apagando…"
                destructive
                onConfirm={() => erase(items)}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
