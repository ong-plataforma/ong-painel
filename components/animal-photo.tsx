import { cn } from "@/lib/cn";
import type { Photo } from "@/lib/api/schemas";

/** Capa do animal em miniatura; sem foto, um quadro vazio. */
export function AnimalThumb({ photo, name }: { photo?: Photo; name: string }) {
  const box = "aspect-4/3 w-20 flex-none rounded-box border border-border bg-neutral-soft";
  return photo ? (
    <img
      src={photo.thumbnail_url}
      alt={photo.alt ?? `Foto de ${name}`}
      className={cn(box, "object-cover")}
    />
  ) : (
    <span aria-hidden="true" className={box} />
  );
}
