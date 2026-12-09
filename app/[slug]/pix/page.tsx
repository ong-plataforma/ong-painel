"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, trocaPixSchema } from "@/lib/api/schemas";
import { formatDateTime, formatPixKey } from "@/lib/format";
import { useOng } from "@/lib/session/ong";

const ongResponse = envelope(ongSchema);
const changesResponse = envelope(z.array(trocaPixSchema));

const TIPO = { cnpj: "CNPJ", aleatoria: "Aleatória" } as const;
type Tipo = keyof typeof TIPO;

const INVALID = "Use um CNPJ ou uma chave aleatória.";

/** Só o formato; os dígitos verificadores do CNPJ são conferidos pela API. */
function normalizeKey(tipo: Tipo, value: string): string | null {
  const key = value.trim();
  if (tipo === "cnpj") {
    const clean = key.replace(/[./\s-]/g, "");
    return /^\d{14}$/.test(clean) ? clean : null;
  }
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key) ? key.toLowerCase() : null;
}

export default function PixPage() {
  const { slug } = useOng();
  const base = `/ongs/${slug}`;
  const ong = useApi(base, ongResponse);
  const changes = useApi(`${base}/pix/changes`, changesResponse);

  if (!ong.data || !changes.data) {
    return (
      <>
        <PageHeader title="Pix" />
        <Pending
          error={ong.error ?? changes.error}
          loadingLabel="Carregando o Pix"
          errorTitle="Não foi possível carregar a chave Pix."
          onRetry={() => Promise.all([ong.mutate(), changes.mutate()])}
        />
      </>
    );
  }

  const { chave_pix: key, tipo_chave_pix: tipo } = ong.data;

  return (
    <>
      <PageHeader title="Pix" />
      {key ? (
        <Card>
          <h2 className="font-semibold">Chave atual</h2>
          <p className="font-mono break-all">{formatPixKey(key)}</p>
          <p className="text-sm text-muted">
            {tipo && `${TIPO[tipo]}. `}As doações vão direto para a conta da ONG.
          </p>
        </Card>
      ) : (
        <Card className="justify-items-center px-4 py-8 text-center">
          <h2 className="text-xl font-semibold">Nenhuma chave cadastrada</h2>
          <p className="text-muted">Sem chave, o catálogo não mostra a doação.</p>
        </Card>
      )}

      <KeyForm base={base} onChanged={() => Promise.all([ong.mutate(), changes.mutate()])} />

      {changes.data.length > 0 && (
        <>
          <h2 className="font-semibold">Histórico de trocas</h2>
          <ul className="grid gap-2">
            {changes.data.map((change) => (
              <li
                key={`${change.criado_em}:${change.chave_nova}`}
                className="rounded-box border border-border bg-surface px-4 py-3"
              >
                <strong>{change.usuario_nome ?? "Conta removida"}</strong>
                <div className="text-sm text-muted">{formatDateTime(change.criado_em)}</div>
                <div className="text-sm break-all">
                  De{" "}
                  <span className="font-mono">
                    {change.chave_anterior ? formatPixKey(change.chave_anterior) : "sem chave"}
                  </span>{" "}
                  para <span className="font-mono">{formatPixKey(change.chave_nova)}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function KeyForm({ base, onChanged }: { base: string; onChanged: () => Promise<unknown> }) {
  const [tipo, setTipo] = useState<Tipo>("cnpj");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const key = normalizeKey(tipo, value);

  async function save() {
    try {
      await api(`${base}/pix`, ongResponse, {
        method: "PUT",
        body: { tipo_chave_pix: tipo, chave_pix: key },
      });
    } catch (caught) {
      // Chave recusada: o diálogo fecha e a explicação fica no campo.
      if (!(caught instanceof ApiError && caught.status === 422)) throw caught;
      setError(caught.fieldError("chave_pix") ?? INVALID);
      return;
    }
    // Recarrega antes de limpar: o diálogo ainda mostra a chave enquanto está aberto.
    await onChanged();
    setValue("");
    toast.success("Chave Pix trocada.");
  }

  return (
    <form
      method="post"
      noValidate
      className={cardClass}
      onSubmit={(event) => {
        event.preventDefault();
        trigger.current?.click();
      }}
    >
      <h2 className="font-semibold">Trocar chave</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Tipo de chave" className="content-start">
          {(control) => (
            <Select
              {...control}
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as Tipo);
                setError(undefined);
              }}
            >
              {Object.entries(TIPO).map(([option, label]) => (
                <option key={option} value={option}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          label="Chave Pix"
          help="Só CNPJ ou chave aleatória. CPF, telefone e e-mail não são aceitos."
          error={error}
        >
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(undefined);
              }}
              className="font-mono"
            />
          )}
        </Field>
      </div>
      <ConfirmDialog
        trigger={
          <Button
            ref={trigger}
            className="justify-self-start"
            onClick={(event) => {
              // Formato errado não abre a confirmação.
              if (!key) {
                event.preventDefault();
                setError(INVALID);
              }
            }}
          >
            Salvar chave
          </Button>
        }
        title="Trocar a chave Pix?"
        description="As próximas doações vão para a chave nova. A troca fica registrada e a coordenação é avisada por e-mail."
        confirmLabel="Trocar chave"
        loadingLabel="Trocando…"
        onConfirm={save}
      >
        <p className="font-mono break-all">{key && formatPixKey(key)}</p>
      </ConfirmDialog>
    </form>
  );
}
