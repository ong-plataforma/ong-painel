import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:border-border disabled:bg-neutral-soft disabled:text-muted disabled:opacity-60 aria-disabled:cursor-progress",
  {
    variants: {
      variant: {
        primary:
          // A borda é o papel derivado com 3:1: cor escura no tema escuro não some (ADR-0001).
          "border-accent-border bg-primary text-primary-foreground enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed [a&]:hover:bg-primary-hover [a&]:active:bg-primary-pressed",
        secondary: "border-border bg-neutral-soft text-foreground hover:bg-border",
        // Contorno: ações de linha (Remover, Cancelar convite, Encerrar, Excluir).
        outline: "border-accent-border bg-surface text-accent-text hover:bg-neutral-soft",
        // Sólido (Figma: Apagar dados, Excluir). Ação de linha que apaga usa outline com ícone.
        destructive:
          "border-danger bg-danger text-on-danger enabled:hover:border-danger-hover enabled:hover:bg-danger-hover enabled:active:border-danger-pressed enabled:active:bg-danger-pressed",
        ghost: "border-transparent text-accent-text hover:bg-neutral-soft",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /**
     * Rótulo enquanto a ação roda; o botão ignora cliques. Usa `aria-disabled`
     * porque `disabled` tiraria o foco de quem usa o teclado.
     */
    loading?: string | false;
  };

export function Button({
  className,
  variant,
  block,
  loading,
  disabled,
  children,
  type = "button",
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, block }), className)}
      disabled={disabled}
      aria-disabled={loading ? true : undefined}
      aria-busy={loading ? true : undefined}
      {...props}
      // `preventDefault` também barra o envio do formulário, inclusive por Enter.
      onClick={loading ? (event) => event.preventDefault() : onClick}
    >
      {loading ? (
        <>
          <LoaderCircle
            aria-hidden="true"
            size={20}
            className="animate-spin motion-reduce:animate-none"
          />
          {loading}
        </>
      ) : (
        children
      )}
    </button>
  );
}
