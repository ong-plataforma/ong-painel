"use client";

import { Check, ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, type Ong } from "@/lib/api/schemas";
import { brandStyle, DEFAULT_ACCENT, safeColor } from "@/lib/contraste";
import { useOng } from "@/lib/session/ong";

const schema = envelope(ongSchema);
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Errors = Partial<Record<"name" | "color" | "whatsapp" | "privacy_email", string>>;

export default function BrandPage() {
  const { slug } = useOng();
  const { data, error, mutate } = useApi(`/ongs/${slug}`, schema);

  return (
    <>
      <PageHeader title="Marca">
        <p className="text-muted">Como a ONG aparece no painel e no catálogo.</p>
      </PageHeader>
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

/** Prévia de um tema: a cor da ONG vai só nos papéis derivados (ADR-0008). */
function ThemePreview({
  theme,
  label,
  color,
  testId,
}: {
  theme: "theme-light" | "theme-dark";
  label: string;
  color: string;
  testId?: string;
}) {
  const style = brandStyle(color);

  return (
    <div
      style={style}
      data-testid={testId}
      className={`${theme} ong-brand grid content-start gap-3 rounded-box border border-border bg-background p-4 text-foreground`}
    >
      <h3 className="text-base font-semibold">{label}</h3>
      <span className="inline-flex w-fit items-center gap-2 rounded-box border border-success bg-success-soft px-2.5 py-0.5 text-sm font-medium text-success">
        <span aria-hidden="true" className="size-2 rounded-full bg-success" />
        Disponível
      </span>
      <span className="inline-flex min-h-11 items-center justify-center rounded-box border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground">
        Quero adotar
      </span>
      <span className="inline-flex min-h-11 items-center justify-center rounded-box border border-border-strong bg-surface px-4 text-sm font-semibold text-foreground">
        Compartilhar
      </span>
      <div className="grid gap-1">
        <span className="text-sm font-semibold">E-mail</span>
        <span className="rounded-box border-2 border-danger bg-surface px-3 py-2 text-sm text-muted">
          nome@
        </span>
        <span className="text-sm text-danger">Erro: informe um e-mail válido</span>
      </div>
      <span className="justify-self-center text-sm font-semibold text-accent-text">
        Ver todos os animais
      </span>
    </div>
  );
}

function BrandForm({ ong, onSaved }: { ong: Ong; onSaved: (ong: Ong) => unknown }) {
  const { mutate } = useSWRConfig();
  const action = useAction();
  const logo = useAction();
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(ong.name);
  const [color, setColor] = useState(ong.color);
  const [errors, setErrors] = useState<Errors>({});
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  // Controlado: depois de apagar, o número antigo não pode ficar no campo e voltar no próximo Salvar.
  const [phone, setPhone] = useState(ong.whatsapp ?? "");

  /** Apagar vale na hora, sem levar junto o que ainda não foi salvo no formulário. */
  async function erased(next: Ong, message: string) {
    setSaved(false);
    await onSaved(next);
    toast.success(message);
  }

  /** Trocar o logo envia o arquivo na hora (UC007 A1); o que está no formulário não vai junto. */
  async function changeLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setLogoError("Use JPG, PNG ou WebP de até 5 MB.");
      return;
    }
    setLogoError(null);
    await logo.run(async () => {
      const body = new FormData();
      body.set("logo", file);
      const updated = await api(`/ongs/${ong.slug}/logo`, schema, { method: "POST", body });
      await onSaved(updated);
      await mutate("/auth/me");
      toast.success("Logo trocado.");
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const whatsapp = phone.trim();
    const email = String(data.get("privacy_email")).trim();

    const next: Errors = {
      name: name.trim() ? undefined : "Informe o nome da ONG.",
      color: /^#[0-9a-fA-F]{6}$/.test(color) ? undefined : "Use o formato #RRGGBB.",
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
      const updated = await api(`/ongs/${ong.slug}`, schema, {
        method: "PATCH",
        // Sem número, o campo não vai: apagar é só pelo botão, com confirmação.
        body: {
          name: name.trim(),
          color,
          privacy_email: email,
          ...(whatsapp ? { whatsapp } : {}),
        },
      });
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
      <form method="post" noValidate onSubmit={submit} className="grid gap-4">
        <Card>
          <h2 className="font-semibold">Dados da ONG</h2>
          <Field label="Nome da ONG" help="Aparece no topo do catálogo." error={error("name")}>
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
          <Field
            label="E-mail de privacidade"
            help="Obrigatório. Recebe pedidos sobre dados pessoais."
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
                <Button
                  variant="secondary"
                  className="justify-self-start"
                  disabled={action.busy || logo.busy}
                >
                  <Trash2 aria-hidden="true" size={16} />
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
        </Card>

        <Card>
          <h2 className="font-semibold">Logo</h2>
          {logoError && (
            <Alert tone="danger" title="Logo não trocado.">
              <p>{logoError}</p>
            </Alert>
          )}
          {logo.error && <Alert tone="danger" title={errorText(logo.error)} />}
          {ong.logo_url ? (
            // Coordenação vê qual logo está valendo, antes e depois de trocar ou apagar.
            <div className="flex items-center gap-3">
              <img
                src={ong.logo_url}
                alt="Logo atual da ONG"
                className="size-12 flex-none rounded-box border border-border object-cover"
              />
              <span className="text-sm text-muted">Logo atual no catálogo.</span>
            </div>
          ) : (
            <p className="text-sm text-muted">
              Nenhum logo cadastrado. O catálogo mostra o nome da ONG.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              ref={logoInput}
              type="file"
              aria-label="Logo"
              accept={TYPES.join(",")}
              tabIndex={-1}
              className="sr-only"
              onChange={changeLogo}
            />
            <Button
              variant="secondary"
              loading={logo.busy && "Enviando…"}
              disabled={action.busy}
              onClick={() => logoInput.current?.click()}
            >
              <ImagePlus aria-hidden="true" size={16} />
              Trocar logo
            </Button>
            {ong.logo_url && (
              <ConfirmDialog
                trigger={
                  <Button variant="secondary" disabled={action.busy || logo.busy}>
                    <Trash2 aria-hidden="true" size={16} />
                    Apagar logo
                  </Button>
                }
                title="Apagar o logo?"
                description="O catálogo passa a mostrar só o nome."
                confirmLabel="Apagar"
                loadingLabel="Apagando…"
                destructive
                // Pelo `logo.run`, o botão Salvar fica desabilitado enquanto o apagar roda.
                onConfirm={() =>
                  logo.run(async () => {
                    await erased(
                      await api(`/ongs/${ong.slug}/logo`, schema, { method: "DELETE" }),
                      "Logo apagado.",
                    );
                    await mutate("/auth/me");
                  })
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">Cor</h2>
          <Field label="Cor da ONG" help="No formato #RRGGBB." error={error("color")}>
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
          <Button
            variant="secondary"
            className="justify-self-start"
            disabled={color.toLowerCase() === DEFAULT_ACCENT}
            onClick={() => setColor(DEFAULT_ACCENT)}
          >
            <RefreshCw aria-hidden="true" size={16} />
            Restaurar padrão
          </Button>
        </Card>

        <section aria-labelledby="previa-titulo" className={cardClass}>
          <h2 id="previa-titulo" className="font-semibold">
            Prévia
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <ThemePreview theme="theme-light" label="Tema claro" color={color} testId="previa" />
            <ThemePreview
              theme="theme-dark"
              label="Tema escuro"
              color={color}
              testId="previa-escuro"
            />
          </div>
        </section>

        {/* Com o logo em envio ou exclusão, o PATCH chegaria junto e o cache voltaria com o logo antigo. */}
        <Button
          type="submit"
          className="justify-self-start"
          disabled={logo.busy}
          loading={action.busy && "Salvando…"}
        >
          <Check aria-hidden="true" size={16} />
          Salvar
        </Button>
      </form>
    </>
  );
}
