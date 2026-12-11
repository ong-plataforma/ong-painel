import { cn } from "@/lib/cn";

// 14 px como no Figma. Abaixo de 16 px o iOS Safari amplia a tela ao focar o
// campo; trocar para `text-base sm:text-sm` se isso pesar mais que o desenho.
const control =
  "min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-foreground disabled:bg-neutral-soft disabled:text-muted disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-danger";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(control, "field-sizing-content min-h-28 resize-none", className)}
      {...props}
    />
  );
}

// Select nativo (teclado, leitor de tela e seletor do celular), desenhado como
// a caixa do Figma: sem a seta do sistema e com um triângulo à direita.
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative w-full">
      <select className={cn(control, "appearance-none pr-9", className)} {...props} />
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted"
      >
        ▾
      </span>
    </div>
  );
}
