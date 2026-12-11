import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const OFF =
  "aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:bg-neutral-soft aria-disabled:text-muted aria-disabled:opacity-60";

/** Resumo da página e os botões Anterior e Próxima. */
export function Pagination({
  summary,
  previous,
  next,
}: {
  summary: string;
  previous?: () => void;
  next?: () => void;
}) {
  const button = (label: string, Icon: typeof ChevronLeft, go?: () => void) => (
    // `aria-disabled` e não `disabled`: na última página o foco continua no botão.
    <Button
      variant="secondary"
      className={`max-[360px]:flex-1 ${OFF}`}
      aria-disabled={go ? undefined : true}
      onClick={go}
    >
      <Icon aria-hidden="true" size={16} />
      {label}
    </Button>
  );

  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-xs text-muted">
        {summary}
      </p>
      <div className="flex flex-wrap gap-3 max-[360px]:w-full max-[360px]:gap-2">
        {button("Anterior", ChevronLeft, previous)}
        {button("Próxima", ChevronRight, next)}
      </div>
    </nav>
  );
}
