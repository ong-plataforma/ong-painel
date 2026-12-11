import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-box border px-4 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-muted aria-disabled:cursor-progress aria-disabled:border-border aria-disabled:bg-border aria-disabled:text-muted",
  {
    variants: {
      variant: {
        primary:
          "border-primary bg-primary text-primary-foreground enabled:hover:border-primary-hover enabled:hover:bg-primary-hover enabled:active:border-primary-pressed enabled:active:bg-primary-pressed [a&]:hover:border-primary-hover [a&]:hover:bg-primary-hover [a&]:active:border-primary-pressed [a&]:active:bg-primary-pressed",
        secondary: "border-border-strong bg-surface text-foreground hover:bg-neutral-soft",
        // Sólido (Figma: Apagar dados, Excluir). Ação de linha que apaga usa secondary com ícone.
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
      {loading || children}
    </button>
  );
}
