/** Esqueleto de lista ou tela; só aparece depois de 300 ms. */
export function Loading({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div aria-busy="true" role="status" className="delayed grid gap-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-box bg-border" />
      ))}
    </div>
  );
}
