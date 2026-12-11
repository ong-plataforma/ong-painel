"use client";

import { RefreshCw } from "lucide-react";
import { useRef, useState } from "react";
import { z } from "zod";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { failureText } from "@/lib/action";
import { api, ApiError } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, pixChangeSchema } from "@/lib/api/schemas";
import { formatDate, formatPixKey } from "@/lib/format";
import { useOng } from "@/lib/session/ong";

const SUBTITLE = <p className="text-muted">A chave que o catálogo mostra para doações.</p>;

const ongResponse = envelope(ongSchema);
const changesResponse = envelope(z.array(pixChangeSchema));

const PIX_KEY_TYPE = { cnpj: "CNPJ", random: "Chave aleatória" } as const;
type PixKeyType = keyof typeof PIX_KEY_TYPE;

const INVALID: Record<PixKeyType, string> = {
  cnpj: "Erro: o CNPJ tem 14 números",
  random: "Erro: chave aleatória inválida",
};

/** E-mail, telefone ou CPF: tipos recusados antes de enviar (UC016, E1). */
const PERSONAL_KEY = /@|^\+|^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$|^\(\d{2}\)\s?\d{4,5}-?\d{4}$/;

type Notice = { tone: "success" | "danger"; title: string; text: string };

const SAVED: Notice = {
  tone: "success",
  title: "Chave trocada",
  text: "A coordenação foi avisada por e-mail.",
};
const REFUSED: Notice = {
  tone: "danger",
  title: "Esse tipo de chave não é aceito",
  text: "CPF, telefone e e-mail exporiam dado pessoal. Use CNPJ ou chave aleatória.",
};

/** Só o formato; os dígitos verificadores do CNPJ são conferidos pela API. */
function normalizeKey(type: PixKeyType, value: string): string | null {
  const key = value.trim();
  if (type === "cnpj") {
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
  const [notice, setNotice] = useState<Notice | null>(null);

  if (!ong.data || !changes.data) {
    return (
      <>
        <PageHeader title="Pix">{SUBTITLE}</PageHeader>
        <Pending
          error={ong.error ?? changes.error}
          loadingLabel="Carregando o Pix"
          errorTitle="Não foi possível carregar a chave Pix"
          onRetry={() => Promise.all([ong.mutate(), changes.mutate()])}
        />
      </>
    );
  }

  const { pix_key: key, pix_key_type: keyType } = ong.data;

  return (
    <>
      <PageHeader title="Pix">{SUBTITLE}</PageHeader>
      {notice && (
        <Alert tone={notice.tone} title={notice.title}>
          <p>{notice.text}</p>
        </Alert>
      )}
      {key ? (
        <Card>
          <h2 className="text-lg font-semibold">Chave atual</h2>
          <div className="grid gap-1">
            <p className="break-all">{formatPixKey(key)}</p>
            <p className="text-muted">
              {[
                keyType && PIX_KEY_TYPE[keyType],
                changes.data[0] && `desde ${formatDate(changes.data[0].created_at)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </Card>
      ) : (
        <Alert title="Nenhuma chave cadastrada">
          <p>O catálogo não mostra doação por Pix.</p>
        </Alert>
      )}

      <KeyForm
        base={base}
        current={key}
        onNotice={setNotice}
        onChanged={() => Promise.all([ong.mutate(), changes.mutate()])}
      />

      {changes.data.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold">Histórico de trocas</h2>
          <ul className="grid gap-4">
            {changes.data.map((change) => (
              <li
                key={`${change.created_at}:${change.new_key}`}
                className="grid gap-1 wrap-anywhere"
              >
                <p>
                  {formatDate(change.created_at)} · {change.user_name ?? "Conta removida"}
                </p>
                <p className="text-muted">
                  {change.previous_key
                    ? `De ${formatPixKey(change.previous_key)} para ${formatPixKey(change.new_key)}`
                    : `Primeira chave: ${formatPixKey(change.new_key)}`}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function KeyForm({
  base,
  current,
  onNotice,
  onChanged,
}: {
  base: string;
  current: string | null | undefined;
  onNotice: (notice: Notice | null) => void;
  onChanged: () => Promise<unknown>;
}) {
  const [keyType, setKeyType] = useState<PixKeyType>("cnpj");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const key = normalizeKey(keyType, value);
  const title = current ? "Trocar chave" : "Cadastrar chave";

  async function save() {
    onNotice(null);
    try {
      await api(`${base}/pix`, ongResponse, {
        method: "PUT",
        body: { pix_key_type: keyType, pix_key: key },
      });
    } catch (caught) {
      // O diálogo fecha: chave recusada se explica no campo, o resto no topo.
      if (!(caught instanceof ApiError)) throw caught;
      if (caught.status === 422) {
        setError(caught.fieldError("pix_key") ?? INVALID[keyType]);
        return;
      }
      onNotice({
        tone: "danger",
        title: "A chave não foi trocada",
        text: failureText(caught, "Confira a chave atual e tente de novo."),
      });
      // Mostra a chave que está valendo antes de nova tentativa (UC016, E5).
      await onChanged();
      return;
    }
    // Recarrega antes de limpar: o diálogo ainda mostra a chave enquanto está aberto.
    await onChanged();
    setValue("");
    onNotice(SAVED);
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
      <h2 className="text-lg font-semibold">{title}</h2>
      <Field label="Tipo">
        {(control) => (
          <Select
            {...control}
            value={keyType}
            onChange={(e) => {
              setKeyType(e.target.value as PixKeyType);
              setError(undefined);
              onNotice(null);
            }}
          >
            {Object.entries(PIX_KEY_TYPE).map(([option, label]) => (
              <option key={option} value={option}>
                {label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Nova chave" help="A pontuação é removida sozinha." error={error}>
        {(control) => (
          <Input
            {...control}
            autoComplete="off"
            placeholder={keyType === "cnpj" ? "11.111.111/1111-11" : undefined}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(undefined);
              onNotice(null);
            }}
          />
        )}
      </Field>
      <ConfirmDialog
        trigger={
          <Button
            ref={trigger}
            className="sm:justify-self-start"
            onClick={(event) => {
              // Formato errado não abre a confirmação.
              if (key) return;
              event.preventDefault();
              if (PERSONAL_KEY.test(value.trim())) onNotice(REFUSED);
              else setError(INVALID[keyType]);
            }}
          >
            <RefreshCw aria-hidden="true" size={16} />
            {title}
          </Button>
        }
        title="Trocar a chave Pix?"
        description={
          !key
            ? ""
            : current
              ? `De ${formatPixKey(current)} para ${formatPixKey(key)}.`
              : `As doações passam a ir para ${formatPixKey(key)}.`
        }
        confirmLabel="Confirmar troca"
        loadingLabel="Trocando…"
        onConfirm={save}
      />
    </form>
  );
}
