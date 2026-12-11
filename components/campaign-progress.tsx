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
      <div className="grid gap-1 break-words">
        <p className="text-sm">
          {formatMoney(raised)} de {formatMoney(goal)}
        </p>
        <p className="text-sm text-muted">{value}% da meta</p>
      </div>
      {/* Decorativa: o texto acima diz o mesmo. */}
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </>
  );
}
