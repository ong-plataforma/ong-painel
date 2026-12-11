import { Check } from "lucide-react";

/** Caixa de seleção nativa, desenhada como no Figma, com o rótulo clicável. */
export function Checkbox({
  label,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <span className="relative grid size-5 flex-none">
        <input
          type="checkbox"
          className="peer size-5 appearance-none rounded-md border border-border-strong bg-surface checked:border-accent-border checked:bg-primary"
          {...props}
        />
        <Check
          aria-hidden="true"
          size={14}
          strokeWidth={2}
          className="pointer-events-none absolute inset-0 m-auto hidden text-primary-foreground peer-checked:block"
        />
      </span>
      <span>{label}</span>
    </label>
  );
}
