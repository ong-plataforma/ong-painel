"use client";

import { useState } from "react";
import { Image as ImageIcon, Star, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { errorText, useAction } from "@/lib/action";
import { ApiError } from "@/lib/api/client";
import type { Animal } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { fitPhoto, MAX_BYTES } from "@/lib/image";

export const MAX_PHOTOS = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const REFUSED = "Use JPG, PNG ou WebP de até 10 MB, no máximo 10 fotos.";

/**
 * Fotos de um animal já salvo. Enviar, trocar a capa e remover valem na hora; o
 * texto alternativo (`alt:<id>`) vai junto com o Salvar do formulário em volta.
 */
export function PhotoGrid({
  animal,
  onUpload,
  onCover,
  onRemove,
}: {
  animal: Animal;
  onUpload: (file: File) => Promise<unknown>;
  onCover: (photoId: string) => Promise<unknown>;
  onRemove: (photoId: string) => Promise<unknown>;
}) {
  const [sending, setSending] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);
  const cover = useAction();
  const room = MAX_PHOTOS - animal.photos.length;

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;

    setSending(true);
    setFailures([]);
    // Cada falha leva o nome do arquivo: com vários, a pessoa precisa saber qual.
    const failed = files.slice(room).map((file) => `${file.name}: ${REFUSED}`);
    // Uma por requisição, na ordem escolhida; a primeira vira a capa.
    for (const original of files.slice(0, room)) {
      const file = TYPES.includes(original.type) ? await fitPhoto(original) : original;
      if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
        failed.push(`${original.name}: ${REFUSED}`);
        continue;
      }
      try {
        await onUpload(file);
      } catch (error) {
        const reason = !(error instanceof ApiError)
          ? "Algo falhou. Tente de novo."
          : error.status === 422
            ? (error.fieldError("photo") ?? REFUSED)
            : errorText(error);
        failed.push(`${original.name}: ${reason}`);
      }
    }
    setFailures(failed);
    setSending(false);
  }

  const picker = (label: string) => (
    <label
      className={cn(
        buttonVariants({ variant: "secondary" }),
        sending && "cursor-progress border-border bg-neutral-soft text-muted opacity-60",
        "cursor-pointer justify-self-start focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring",
      )}
    >
      <ImageIcon aria-hidden="true" size={16} />
      {sending ? "Enviando…" : label}
      <input
        type="file"
        multiple
        accept={TYPES.join(",")}
        className="sr-only"
        aria-disabled={sending || undefined}
        onClick={(event) => sending && event.preventDefault()}
        onChange={pick}
      />
    </label>
  );

  return (
    <>
      <p className="text-sm text-muted">
        {animal.photos.length > 0 && `${animal.photos.length} de ${MAX_PHOTOS} fotos. `}A
        localização e outros metadados são removidos no envio.
      </p>
      <p role="status" className="sr-only">
        {sending ? "Enviando fotos" : ""}
      </p>
      {failures.length > 0 && (
        <Alert tone="danger" title="Foto não enviada">
          {failures.map((failure, index) => (
            // Dois arquivos de mesmo nome dão a mesma linha.
            <p key={index} className="break-all">
              {failure}
            </p>
          ))}
        </Alert>
      )}
      {cover.error && <Alert tone="danger" title={errorText(cover.error)} />}

      {animal.photos.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-box border-2 border-dashed border-border-strong p-6 text-center">
          <p className="text-sm text-muted">Até 10 fotos, 10 MB cada (JPG, PNG ou WebP)</p>
          {picker("Escolher fotos")}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {animal.photos.map((photo, index) => (
            <li
              key={photo.id}
              className={cn(
                "flex items-start gap-3 rounded-box border p-3 max-[360px]:flex-col",
                photo.is_cover ? "border-2 border-foreground" : "border-border",
              )}
            >
              <img
                src={photo.thumbnail_url}
                alt={photo.alt ?? `Foto ${index + 1} de ${animal.name}`}
                className="aspect-4/3 w-24 flex-none rounded-lg object-cover"
              />
              <div className="grid min-w-0 flex-1 gap-2 max-[360px]:w-full">
                <Field label="Texto alternativo da foto">
                  {(control) => (
                    // Área de texto de uma linha: no telefone a dica quebra, como no Figma.
                    <Textarea
                      {...control}
                      rows={1}
                      className="field-sizing-content min-h-11 resize-y py-2.75"
                      onKeyDown={(event) => {
                        // Enter envia o formulário, como num campo de uma linha.
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }}
                      aria-label={`Texto alternativo da foto ${index + 1}`}
                      name={`alt:${photo.id}`}
                      maxLength={200}
                      placeholder="Descreva a foto para quem não a vê"
                      defaultValue={photo.alt ?? ""}
                    />
                  )}
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  {photo.is_cover ? (
                    <Badge tone="info">Foto de capa</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      loading={cover.busy && "Trocando…"}
                      onClick={() => cover.run(() => onCover(photo.id))}
                    >
                      <Star aria-hidden="true" size={16} />
                      Tornar capa<span className="sr-only"> a foto {index + 1}</span>
                    </Button>
                  )}
                  <ConfirmDialog
                    trigger={
                      <Button variant="outline">
                        <Trash2 aria-hidden="true" size={16} />
                        Remover<span className="sr-only"> foto {index + 1}</span>
                      </Button>
                    }
                    title="Remover esta foto?"
                    description="A foto sai do cadastro do animal."
                    confirmLabel="Remover"
                    loadingLabel="Removendo…"
                    destructive
                    onConfirm={() => onRemove(photo.id)}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {animal.photos.length > 0 && room > 0 && picker("Adicionar mais fotos")}
    </>
  );
}
