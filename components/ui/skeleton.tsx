import { cn } from "@/lib/cn";

/** Esqueleto de lista ou tela; só aparece depois de 300 ms. */
export function Loading({
  label,
  rows = 5,
  rowClassName,
}: {
  label: string;
  rows?: number;
  rowClassName?: string;
}) {
  return (
    <div aria-busy="true" role="status" className="delayed grid gap-2.5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className={cn("h-12 animate-pulse rounded-box bg-neutral-soft", rowClassName)}
        />
      ))}
    </div>
  );
}
