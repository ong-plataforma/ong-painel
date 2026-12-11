import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

// 16 px nos campos para o iOS não ampliar a tela.
const control =
  "min-h-11 w-full rounded-box border border-border-strong bg-surface px-3 py-2 text-base text-foreground disabled:bg-border disabled:text-muted aria-invalid:border-2 aria-invalid:border-danger";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 resize-y", className)} {...props} />;
}

// Select nativo (teclado, leitor de tela e seletor do celular), desenhado como
// a caixa do Figma: sem a seta do sistema e com um chevron à direita.
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative w-full">
      <select className={cn(control, "appearance-none pr-9", className)} {...props} />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
