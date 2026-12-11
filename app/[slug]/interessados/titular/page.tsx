"use client";

import { Download, Search, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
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
import { digits, formatPhone, timeAgo } from "@/lib/format";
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
  // Sobe a cada troca de telefone: exclusão que termina depois não mexe no titular novo.
  const generation = useRef(0);

  function changePhone(value: string) {
    generation.current += 1;
    setPhone(value);
    setResult(null);
    setNotice(null);
    exportAction.reset();
  }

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
    const generationAtStart = generation.current;
    const outcomes = await Promise.allSettled(
      items.map((item) => apiVoid(`${base}/${item.id}`, { method: "DELETE" })),
    );
    if (generationAtStart !== generation.current) return;
    const erased = new Set(
      items.filter((_, i) => outcomes[i].status === "fulfilled").map((p) => p.id),
    );
    setResult((current) => {
      if (!current) return current;
      return { ...current, items: current.items.filter((item) => !erased.has(item.id)) };
    });
    setNotice({
      erased: items.length === erased.size,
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
      <PageHeader title="Titulares">
        <p className="text-muted">Busque, exporte ou apague os dados de quem pediu adoção.</p>
      </PageHeader>

      <form method="post" noValidate onSubmit={submit} className={cardClass}>
        <h2 className="font-semibold">Buscar por telefone</h2>
        <Field
          label="Telefone do titular"
          help="Com DDD. Só os números são usados."
          error={fieldError}
        >
          {(control) => (
            <Input
              {...control}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="(41) 90000-0000"
              disabled={working}
              value={phone}
              onChange={(e) => changePhone(e.target.value)}
            />
          )}
        </Field>
        <Button
          type="submit"
          className="justify-self-start"
          disabled={working}
          loading={search.busy && "Buscando…"}
        >
          <Search aria-hidden="true" size={16} />
          Buscar
        </Button>
      </form>

      {search.error && !fieldError && <Alert tone="danger" title={errorText(search.error)} />}
      {notice?.erased && <Alert tone="success" title="Os dados deste titular foram apagados." />}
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
          <section aria-labelledby="pedidos-titulo" className={cardClass}>
            <h2 id="pedidos-titulo" className="font-semibold">
              {items.length === 1
                ? "1 pedido deste telefone"
                : `${items.length} pedidos deste telefone`}{" "}
              <span className="font-normal text-muted">{formatPhone(result!.phone)}</span>
            </h2>
            <ul className="grid gap-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="grid justify-items-start gap-2 rounded-box border border-border bg-surface px-4 py-3"
                >
                  <div className="min-w-0 break-words">
                    <strong>{item.animal_name}</strong>
                    <div className="text-sm text-muted">
                      {item.name} · {timeAgo(item.created_at)}
                    </div>
                  </div>
                  <Badge tone={ADOPTION_REQUEST_STATUS[item.status].tone}>
                    {ADOPTION_REQUEST_STATUS[item.status].label}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>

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
            <Field label="Formato">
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
            <div className="grid justify-items-start gap-2">
              <Button
                loading={exportAction.busy && "Exportando…"}
                onClick={() => exportData(result!.phone)}
              >
                <Download aria-hidden="true" size={16} />
                Exportar
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="destructive" disabled={working}>
                    <Trash2 aria-hidden="true" size={16} />
                    Apagar dados
                  </Button>
                }
                title="Apagar os dados deste titular?"
                description={`Titular ${formatPhone(result!.phone)}: ${items.length === 1 ? "1 pedido será apagado" : `${items.length} pedidos serão apagados`}. Não dá para desfazer. Exporte antes, se o titular pediu uma cópia.`}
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
