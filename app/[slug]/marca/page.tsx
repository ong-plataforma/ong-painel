"use client";

import { Check, Image as ImageIcon, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { Pending } from "@/components/data-list";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, cardClass } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { api } from "@/lib/api/client";
import { useApi } from "@/lib/api/list";
import { envelope, ongSchema, type Ong } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { brandStyle, DEFAULT_ACCENT, adjustedThemes } from "@/lib/contraste";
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
          errorTitle="Não foi possível carregar os dados da ONG"
          onRetry={() => mutate()}
        />
      )}
    </>
  );
}

function ContrastNotice({ color }: { color: string }) {
  const themes = /^#[0-9a-fA-F]{6}$/.test(color) ? adjustedThemes(color) : [];
  if (themes.length === 0) return null;
  const where =
    themes.length === 2
      ? "Nos temas claro e escuro"
      : `No tema ${themes[0] === "light" ? "claro" : "escuro"}`;
  return (
    <Alert title="Sua cor foi mantida" className="mt-4">
      <p>{where}, ajustamos textos, bordas e foco para manter a leitura.</p>
    </Alert>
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
      className={`${theme} ong-brand rounded-box bg-background p-4 text-foreground`}
    >
      <div className="grid content-start gap-4 rounded-box border border-border bg-surface p-6">
        <h3 className="text-lg font-semibold">{label}</h3>
        <div>
          <Badge tone="success">Disponível</Badge>
        </div>
        <span className={cn(buttonVariants(), "cursor-default")}>Quero adotar</span>
        <span className={cn(buttonVariants({ variant: "secondary" }), "cursor-default")}>
          Compartilhar
        </span>
        <div className="grid gap-1">
          <span className="font-medium">E-mail</span>
          <span className="flex min-h-11 items-center rounded-lg border-2 border-danger px-3 text-muted">
            nome@
          </span>
          <span className="text-xs text-danger">Erro: informe um e-mail válido</span>
        </div>
        <span className="flex min-h-11 items-center pl-4 font-medium text-accent-text">
          Ver todos os animais
        </span>
      </div>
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
  const [privacyEmail, setPrivacyEmail] = useState(ong.privacy_email ?? "");
  const changed =
    name !== ong.name ||
    color.toLowerCase() !== ong.color.toLowerCase() ||
    phone !== (ong.whatsapp ?? "") ||
    privacyEmail !== (ong.privacy_email ?? "");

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
      setLogoError(
        TYPES.includes(file.type) ? "Envie uma imagem de até 5 MB." : "Envie uma imagem.",
      );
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
    const whatsapp = phone.trim();
    const email = privacyEmail.trim();

    const next: Errors = {
      name: name.trim() ? undefined : "Erro: informe o nome da ONG",
      color: /^#[0-9a-fA-F]{6}$/.test(color) ? undefined : "Erro: use o formato #RRGGBB",
      whatsapp: !whatsapp
        ? ong.whatsapp
          ? "Erro: para tirar o número, use Apagar WhatsApp"
          : undefined
        : /^\d{12,13}$/.test(whatsapp)
          ? undefined
          : "Erro: use 12 ou 13 dígitos",
      privacy_email: /^\S+@\S+$/.test(email) ? undefined : "Erro: informe o e-mail de privacidade",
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
  const refusedLogo = logoError ?? (logo.error?.status === 422 ? errorText(logo.error) : null);

  return (
    <>
      {saved && (
        <Alert tone="success" title="Marca salva">
          <p>O catálogo já usa os novos dados.</p>
        </Alert>
      )}
      {action.error && action.error.status !== 422 && (
        <Alert tone="danger" title={errorText(action.error)} />
      )}
      {refusedLogo && (
        <Alert tone="danger" title="Esse arquivo não serve como logo">
          <p>{refusedLogo} O logo atual foi mantido.</p>
        </Alert>
      )}
      {logo.error && !refusedLogo && <Alert tone="danger" title={errorText(logo.error)} />}
      <form method="post" noValidate onSubmit={submit} className="grid gap-6">
        <Card>
          <h2 className="text-lg font-semibold">Dados da ONG</h2>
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
                value={privacyEmail}
                onChange={(e) => setPrivacyEmail(e.target.value)}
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
                  variant="outline"
                  className="sm:justify-self-start"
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
          <h2 className="text-lg font-semibold">Logo</h2>
          {ong.logo_url ? (
            // UC007 passo 1: mostra os dados atuais; a coordenação vê qual logo vale.
            <div className="flex items-center gap-3">
              <img
                src={ong.logo_url}
                alt="Logo atual da ONG"
                className="size-12 flex-none rounded-lg border border-border object-cover"
              />
              <span className="text-sm text-muted">Logo atual no catálogo.</span>
            </div>
          ) : (
            <Alert title="Nenhum logo cadastrado">
              <p>O catálogo mostra o nome da ONG.</p>
            </Alert>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-2">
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
              <ImageIcon aria-hidden="true" size={16} />
              {ong.logo_url ? "Trocar logo" : "Enviar logo"}
            </Button>
            {ong.logo_url && (
              <ConfirmDialog
                trigger={
                  <Button variant="outline" disabled={action.busy || logo.busy}>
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
          <h2 className="text-lg font-semibold">Cor</h2>
          <Field label="Cor da ONG" help="No formato #RRGGBB." error={error("color")}>
            {(control) => (
              <Input
                {...control}
                name="color"
                maxLength={7}
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            )}
          </Field>
          <Button
            variant="outline"
            className="sm:justify-self-start"
            disabled={color.toLowerCase() === DEFAULT_ACCENT}
            onClick={() => setColor(DEFAULT_ACCENT)}
          >
            <RefreshCw aria-hidden="true" size={16} />
            Restaurar padrão
          </Button>
        </Card>

        <section aria-labelledby="previa-titulo" className={cardClass}>
          <div>
            <h2 id="previa-titulo" className="text-lg font-semibold">
              Prévia
            </h2>
            {/* A região fica montada: trocar de cor atualiza o texto e o leitor anuncia. */}
            <div aria-live="polite">
              <ContrastNotice color={color} />
            </div>
          </div>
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
          className="sm:justify-self-start"
          disabled={logo.busy || !changed}
          loading={action.busy && "Salvando…"}
        >
          <Check aria-hidden="true" size={16} />
          Salvar
        </Button>
      </form>
    </>
  );
}
