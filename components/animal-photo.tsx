import { cn } from "@/lib/cn";

/** Capa do animal em miniatura; sem foto, um quadro vazio. */
export function AnimalThumb({ url, nome }: { url?: string; nome: string }) {
  const box = "size-16 flex-none rounded-box border border-border bg-neutral-soft";
  return url ? (
    <img src={url} alt={`Foto 1 de ${nome}`} className={cn(box, "object-cover")} />
  ) : (
    <span aria-hidden="true" className={box} />
  );
}
