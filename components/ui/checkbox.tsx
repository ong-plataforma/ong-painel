/** Caixa de seleção nativa com o rótulo clicável. */
export function Checkbox({
  label,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" className="size-5 flex-none accent-primary" {...props} />
      <span>{label}</span>
    </label>
  );
}
