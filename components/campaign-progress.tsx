import { formatMoney } from "@/lib/format";

/** Percentual arrecadado. Só mostra 100% quando a meta foi mesmo alcançada. */
export function percent(raised: number, goal: number): number {
  const value = Math.round((raised / goal) * 100);
  return raised < goal ? Math.min(value, 99) : value;
}

export function CampaignProgress({ raised, goal }: { raised: number; goal: number }) {
  const value = percent(raised, goal);

  return (
    <>
      {/* Decorativa: o texto abaixo diz o mesmo. */}
      <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-border">
        <div className="h-full bg-primary" style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <p className="text-sm">
        <strong>{formatMoney(raised)}</strong> de {formatMoney(goal)} ({value}%)
      </p>
    </>
  );
}
