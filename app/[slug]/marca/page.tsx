"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { Pending } from "@/components/data-list";
import { OngMark } from "@/components/ong-mark";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, type Ong } from "@/lib/api/schemas";
import { accentForeground, brandStyle, safeColor } from "@/lib/contraste";
import { useOng } from "@/lib/session/ong";

const schema = envelope(ongSchema);
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Errors = Partial<Record<"name" | "color" | "whatsapp" | "privacy_email" | "logo", string>>;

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

function ThemePreview({
  theme,
  label,
  name,
  color,
  logoUrl,
  testId,
}: {
  theme: "theme-light" | "theme-dark";
  label: string;
  name: string;
  color: string;
  logoUrl: string | null;
  testId?: string;
}) {
  const style = brandStyle(color);

  return (
    <div
      style={style}
      className={`${theme} ong-brand grid gap-3 rounded-box border border-border bg-background p-4 text-foreground`}
    >
      <span className="text-xs font-medium text-muted">{label}</span>
      <div
        data-testid={testId}
        className="flex items-center gap-3 rounded-box bg-accent p-3 text-accent-foreground"
      >
        {/* Cores invertidas: a inicial se destaca sobre a faixa na cor da ONG. */}
        <OngMark name={name} color={accentForeground(color)} logoUrl={logoUrl} />
        <strong className="min-w-0 break-words">{name}</strong>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-box border border-border bg-surface p-3">
        <span className="inline-flex min-h-9 items-center rounded-box bg-primary px-3 text-sm font-semibold text-primary-foreground">
          Botão principal
        </span>
        <span className="inline-flex min-h-9 items-center rounded-box border border-accent-border bg-accent-soft px-3 text-sm font-medium text-accent-text">
          Destaque suave
        </span>
      </div>
    </div>
  );
}

function BrandForm({ ong, onSaved }: { ong: Ong; onSaved: (ong: Ong) => unknown }) {
  const { mutate } = useSWRConfig();
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(ong.name);
  const [color, setColor] = useState(ong.color);
  const [errors, setErrors] = useState<Errors>({});
  // Controlado: depois de apagar, o número antigo não pode ficar no campo e voltar no próximo Salvar.
  const [phone, setPhone] = useState(ong.whatsapp ?? "");

  /** Apagar vale na hora, sem levar junto o que ainda não foi salvo no formulário. */
  async function erased(next: Ong, message: string) {
    setSaved(false);
    await onSaved(next);
    toast.success(message);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const whatsapp = phone.trim();
    const email = String(data.get("privacy_email")).trim();
    const file = (form.elements.namedItem("logo") as HTMLInputElement).files?.[0];

    const next: Errors = {
      name: name.trim() ? undefined : "Informe o nome da ONG.",
      color: /^#[0-9a-fA-F]{6}$/.test(color) ? undefined : "Use o formato #0F766E.",
      logo:
        !file || (TYPES.includes(file.type) && file.size <= 5 * 1024 * 1024)
          ? undefined
          : "Use JPG, PNG ou WebP de até 5 MB.",
      whatsapp: !whatsapp
        ? ong.whatsapp
          ? "Para tirar o número, use Apagar WhatsApp."
          : undefined
        : /^\d{12,13}$/.test(whatsapp)
          ? undefined
          : "Use de 12 a 13 números, com 55 e DDD.",
      privacy_email: /^\S+@\S+$/.test(email) ? undefined : "Informe o e-mail de privacidade.",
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
        // Sem número, o campo não vai: apagar é só pelo botão, com confirmação.
        body: {
          name: name.trim(),
          color,
          privacy_email: email,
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
        <Field label="Nome da ONG" error={error("name")}>
          {(control) => (
            <Input
              {...control}
              name="name"
              maxLength={120}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field label="Cor da ONG" error={error("color")}>
          {(control) => (
            <div className="flex gap-2">
              <input
                type="color"
                aria-label="Escolher cor no seletor"
                value={safeColor(color)}
                onChange={(e) => setColor(e.target.value)}
                className="h-11 w-14 flex-none rounded-box border border-border-strong bg-surface p-1"
              />
              <Input
                {...control}
                name="color"
                maxLength={7}
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          )}
        </Field>
        <div className="grid gap-2">
          <p className="text-sm text-muted">
            Prévia nos temas claro e escuro. Os tons derivados mantêm o contraste para leitura.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <ThemePreview
              theme="theme-light"
              label="Tema claro"
              name={name}
              color={color}
              logoUrl={ong.logo_url}
              testId="previa"
            />
            <ThemePreview
              theme="theme-dark"
              label="Tema escuro"
              name={name}
              color={color}
              logoUrl={ong.logo_url}
              testId="previa-escuro"
            />
          </div>
        </div>
        <Field label="Logo" help="JPG, PNG ou WebP de até 5 MB." error={error("logo")}>
          {(control) => <Input {...control} name="logo" type="file" accept={TYPES.join(",")} />}
        </Field>
        {ong.logo_url ? (
          <ConfirmDialog
            trigger={
              <Button variant="destructive" className="justify-self-start" disabled={action.busy}>
                Apagar logo
              </Button>
            }
            title="Apagar o logo?"
            description="O catálogo passa a mostrar só o nome."
            confirmLabel="Apagar"
            loadingLabel="Apagando…"
            destructive
            onConfirm={async () => {
              await erased(
                await api(`/ongs/${ong.slug}/logo`, schema, { method: "DELETE" }),
                "Logo apagado.",
              );
              await mutate("/auth/me");
            }}
          />
        ) : (
          <Alert title="Nenhum logo cadastrado">
            <p>O catálogo mostra o nome da ONG.</p>
          </Alert>
        )}
        <Field label="WhatsApp" help="Só números, com 55 e DDD." error={error("whatsapp")}>
          {(control) => (
            <Input
              {...control}
              name="whatsapp"
              inputMode="numeric"
              maxLength={13}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          )}
        </Field>
        {ong.whatsapp && (
          <ConfirmDialog
            trigger={
              <Button variant="destructive" className="justify-self-start" disabled={action.busy}>
                Apagar WhatsApp
              </Button>
            }
            title="Apagar o WhatsApp?"
            description="O botão de WhatsApp some do catálogo."
            confirmLabel="Apagar"
            loadingLabel="Apagando…"
            destructive
            onConfirm={async () => {
              const next = await api(`/ongs/${ong.slug}`, schema, {
                method: "PATCH",
                body: { whatsapp: null },
              });
              setPhone("");
              setErrors((current) => ({ ...current, whatsapp: undefined }));
              await erased(next, "WhatsApp apagado.");
            }}
          />
        )}
        <Field
          label="E-mail de privacidade"
          help="Obrigatório: aparece no aviso de privacidade do catálogo."
          error={error("privacy_email")}
        >
          {(control) => (
            <Input
              {...control}
              name="privacy_email"
              type="email"
              required
              defaultValue={ong.privacy_email ?? ""}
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
