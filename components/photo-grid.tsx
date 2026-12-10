"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { errorText, useAction } from "@/lib/action";
import type { Animal } from "@/lib/api/schemas";

export const MAX_PHOTOS = 6;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Grade de até 6 fotos. Cada foto sobe numa requisição. */
export function PhotoGrid({
  animal,
  onUpload,
  onRemove,
}: {
  animal: Animal;
  onUpload: (file: File) => Promise<unknown>;
  onRemove: (photoId: string) => Promise<unknown>;
}) {
  const upload = useAction();
  const [rejected, setRejected] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setFileName(file.name);
    upload.reset();
    if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
      setRejected("Use JPG, PNG ou WebP de até 5 MB.");
      return;
    }
    setRejected(null);
    await upload.run(() => onUpload(file));
  }

  const failure =
    rejected ?? (upload.error && (upload.error.fieldError("photo") ?? errorText(upload.error)));

  return (
    <Card>
      <h2 className="font-semibold">
        Fotos ({animal.photos.length} de {MAX_PHOTOS})
      </h2>
      <p className="text-sm text-muted">
        JPG, PNG ou WebP de até 5 MB. A localização e outros metadados são removidos no envio.
      </p>
      <p role="status" className="sr-only">
        {upload.busy ? "Enviando a foto" : ""}
      </p>
      {failure && (
        <Alert tone="danger" title={`${fileName} não foi enviada.`}>
          <p>{failure}</p>
        </Alert>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(120px,1fr))]">
        {animal.photos.map((photo, index) => (
          <li key={photo.id} className="grid content-start gap-2">
            <img
              src={photo.url}
              alt={`Foto ${index + 1} de ${animal.name}`}
              className="aspect-square w-full rounded-box border border-border object-cover"
            />
            <ConfirmDialog
              trigger={
                <Button variant="secondary">
                  Remover<span className="sr-only"> foto {index + 1}</span>
                </Button>
              }
              title={`Remover a foto ${index + 1}?`}
              description="A foto é apagada e não volta."
              confirmLabel="Remover foto"
              loadingLabel="Removendo…"
              destructive
              onConfirm={() => onRemove(photo.id)}
            />
          </li>
        ))}
        {animal.photos.length < MAX_PHOTOS && (
          <li>
            <label className="grid aspect-square cursor-pointer place-items-center rounded-box border-2 border-dashed border-border-strong p-2 text-center text-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring">
              <span>{upload.busy ? "Enviando…" : "Adicionar foto"}</span>
              <input
                type="file"
                accept={TYPES.join(",")}
                className="sr-only"
                aria-disabled={upload.busy || undefined}
                onClick={(event) => upload.busy && event.preventDefault()}
                onChange={pick}
              />
            </label>
          </li>
        )}
      </ul>
    </Card>
  );
}
