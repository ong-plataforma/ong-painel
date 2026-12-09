"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Pending } from "@/components/data-list";
import { OngMark } from "@/components/ong-mark";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, type Ong } from "@/lib/api/schemas";
import { accentStyle, safeColor } from "@/lib/contraste";
import { useOng } from "@/lib/session/ong";

const schema = envelope(ongSchema);
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Errors = Partial<Record<"nome" | "cor" | "whatsapp" | "email_privacidade" | "logo", string>>;

export default function BrandPage() {
  const { slug } = useOng();
  const { data, error, mutate } = useApi(`/ongs/${slug}`, schema);

  return (
    <>
      <PageHeader title="Marca da ONG" />
      {data ? (
        <BrandForm ong={data} onSaved={(next) => mutate(next, { revalidate: false })} />
      ) : (
        <Pending
          error={error}
          loadingLabel="Carregando a marca"
          errorTitle="Não foi possível carregar os dados da ONG."
          onRetry={() => mutate()}
        />
      )}
    </>
  );
}

function BrandForm({ ong, onSaved }: { ong: Ong; onSaved: (ong: Ong) => unknown }) {
  const { mutate } = useSWRConfig();
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const [nome, setNome] = useState(ong.nome);
  const [cor, setCor] = useState(ong.cor);
  const [errors, setErrors] = useState<Errors>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const whatsapp = String(data.get("whatsapp")).trim();
    const email = String(data.get("email_privacidade")).trim();
    const file = (form.elements.namedItem("logo") as HTMLInputElement).files?.[0];

    const next: Errors = {
      nome: nome.trim() ? undefined : "Informe o nome da ONG.",
      cor: /^#[0-9a-fA-F]{6}$/.test(cor) ? undefined : "Use o formato #0F766E.",
      logo:
        !file || (TYPES.includes(file.type) && file.size <= 5 * 1024 * 1024)
          ? undefined
          : "Use JPG, PNG ou WebP de até 5 MB.",
      whatsapp:
        !whatsapp || /^\d{12,13}$/.test(whatsapp)
          ? undefined
          : "Use de 12 a 13 números, com 55 e DDD.",
      email_privacidade: /^\S+@\S+$/.test(email) ? undefined : "Informe o e-mail de privacidade.",
    };
    setErrors(next);
    setSaved(false);
    const first = Object.entries(next).find(([, message]) => message)?.[0];
    if (first) {
      form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }

    await action.run(async () => {
      let updated = await api(`/ongs/${ong.slug}`, schema, {
        method: "PATCH",
        // A API não aceita WhatsApp vazio: sem valor, o campo não vai.
        body: {
          nome: nome.trim(),
          cor,
          email_privacidade: email,
          ...(whatsapp ? { whatsapp } : {}),
        },
      });
      if (file) {
        const body = new FormData();
        body.set("logo", file);
        updated = await api(`/ongs/${ong.slug}/logo`, schema, { method: "POST", body });
        (form.elements.namedItem("logo") as HTMLInputElement).value = "";
      }
      await onSaved(updated);
      // Nome, cor e logo do topo vêm da sessão.
      await mutate("/auth/me");
      setSaved(true);
    });
  }

  const error = (field: keyof Errors) => errors[field] ?? action.error?.fieldError(field);
  const invalid = Object.values(errors).some(Boolean) || action.error?.status === 422;

  return (
    <>
      {saved && <Alert tone="success" title="Marca salva. O catálogo já usa os novos dados." />}
      {invalid ? (
        <Alert tone="danger" title="Confira os campos marcados." />
      ) : (
        action.error && <Alert tone="danger" title={errorText(action.error)} />
      )}
      <form method="post" noValidate onSubmit={submit} className={cardClass}>
        <Field label="Nome da ONG" error={error("nome")}>
          {(control) => (
            <Input
              {...control}
              name="nome"
              maxLength={120}
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          )}
        </Field>
        <Field label="Cor da ONG" error={error("cor")}>
          {(control) => (
            <div className="flex gap-2">
              <input
                type="color"
                aria-label="Escolher cor no seletor"
                value={safeColor(cor)}
                onChange={(e) => setCor(e.target.value)}
                className="h-11 w-14 flex-none rounded-box border border-border-strong bg-surface p-1"
              />
              <Input
                {...control}
                name="cor"
                maxLength={7}
                value={cor}
                onChange={(e) => setCor(e.target.value)}
              />
            </div>
          )}
        </Field>
        <div className="grid gap-1">
          <p className="text-sm text-muted">
            Prévia no catálogo. A cor do texto é escolhida para dar leitura.
          </p>
          <div
            data-testid="previa"
            style={accentStyle(cor)}
            className="flex items-center gap-3 rounded-box bg-accent p-4 text-accent-foreground"
          >
            {/* Cores invertidas: a inicial se destaca sobre a faixa na cor da ONG. */}
            <OngMark
              nome={nome}
              cor={accentStyle(cor)["--accent-foreground"]}
              logoUrl={ong.logo_url}
            />
            <strong className="min-w-0 break-words">{nome}</strong>
          </div>
        </div>
        <Field label="Logo" help="JPG, PNG ou WebP de até 5 MB." error={error("logo")}>
          {(control) => <Input {...control} name="logo" type="file" accept={TYPES.join(",")} />}
        </Field>
        <Field label="WhatsApp" help="Só números, com 55 e DDD." error={error("whatsapp")}>
          {(control) => (
            <Input
              {...control}
              name="whatsapp"
              inputMode="numeric"
              maxLength={13}
              defaultValue={ong.whatsapp ?? ""}
            />
          )}
        </Field>
        <Field
          label="E-mail de privacidade"
          help="Obrigatório: aparece no aviso de privacidade do catálogo."
          error={error("email_privacidade")}
        >
          {(control) => (
            <Input
              {...control}
              name="email_privacidade"
              type="email"
              required
              defaultValue={ong.email_privacidade ?? ""}
            />
          )}
        </Field>
        <Button type="submit" className="justify-self-start" loading={action.busy && "Salvando…"}>
          Salvar marca
        </Button>
      </form>
    </>
  );
}
