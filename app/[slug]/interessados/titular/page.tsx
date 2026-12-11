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
import { Input, Select } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api, apiFile, apiVoid } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { adoptionRequestSchema, envelope, type AdoptionRequest } from "@/lib/api/schemas";
import { digits, formatDate, formatPhone } from "@/lib/format";
import { ADOPTION_REQUEST_STATUS } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const FORMATS = {
  pdf: "application/pdf",
  json: "application/json",
  csv: "text/csv",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
} satisfies Record<components["schemas"]["ExportFormat"], string>;
type Format = keyof typeof FORMATS;

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Solta o arquivo da memória; na volta seguinte, para o navegador já ter começado a baixar.
  setTimeout(() => URL.revokeObjectURL(url));
}

export default function DataSubjectPage() {
  const { slug } = useOng();
  const base = `/ongs/${slug}/adoption-requests`;
  const search = useAction();
  const exportAction = useAction();
  const retry = useAction();
  // Trocar de titular no meio faria o arquivo ou a lista do anterior aparecer sobre o novo.
  const working = exportAction.busy || retry.busy;
  const [format, setFormat] = useState<Format>("pdf");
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
    exportAction.reset();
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

  const exportData = (subject: string) =>
    exportAction.run(async () => {
      const file = await apiFile(`${base}/export`, FORMATS[format], {
        method: "POST",
        body: { phone: subject, format },
      });
      // Sem telefone nem nome no arquivo.
      download(file.blob, file.filename ?? `dados-do-interessado.${format}`);
    });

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
              disabled={working}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          )}
        </Field>
        <Button
          type="submit"
          className="justify-self-start"
          disabled={working}
          loading={search.busy && "Buscando…"}
        >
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
          <Button
            variant="destructive"
            loading={retry.busy && "Apagando…"}
            disabled={exportAction.busy}
            onClick={() => retry.run(() => erase(items))}
          >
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
                    <Button variant="destructive" disabled={working}>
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
          <section aria-labelledby="exportar-titulo" className={cardClass}>
            <h2 id="exportar-titulo" className="font-semibold">
              Exportar ou apagar
            </h2>
            {exportAction.error && (
              <Alert tone="danger" title="Não foi possível exportar">
                <p>
                  {/* 4xx não se resolve repetindo: vale o motivo da API. */}
                  {exportAction.error.status >= 400 && exportAction.error.status < 500
                    ? errorText(exportAction.error)
                    : "Tente de novo."}
                </p>
              </Alert>
            )}
            <Field label="Formato" className="md:max-w-xs">
              {(control) => (
                <Select
                  {...control}
                  value={format}
                  disabled={exportAction.busy}
                  onChange={(e) => {
                    setFormat(e.target.value as Format);
                    exportAction.reset();
                  }}
                >
                  {Object.keys(FORMATS).map((value) => (
                    <option key={value} value={value}>
                      {value.toUpperCase()}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button
                loading={exportAction.busy && "Exportando…"}
                onClick={() => exportData(result!.phone)}
              >
                Exportar
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="destructive" disabled={working}>
                    Apagar dados
                  </Button>
                }
                title="Apagar os dados deste titular?"
                description={`${items.length === 1 ? "1 pedido será apagado" : `${items.length} pedidos serão apagados`}. Não dá para desfazer.`}
                confirmLabel="Apagar"
                loadingLabel="Apagando…"
                destructive
                onConfirm={() => erase(items)}
              />
            </div>
          </section>
        </>
      )}
    </>
  );
}
