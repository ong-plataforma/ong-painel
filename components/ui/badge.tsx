import { cn } from "@/lib/cn";

const TONES = {
  neutral: "border-border-strong bg-neutral-soft text-muted",
  success: "border-current bg-success-soft text-success",
  warning: "border-current bg-warning-soft text-warning",
  danger: "border-current bg-danger-soft text-danger",
  info: "border-current bg-info-soft text-info",
};

/** Selo: contorno e ponto na cor do tom, texto na cor normal. */
export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
        TONES[tone],
      )}
    >
      <span aria-hidden="true" className="size-2 flex-none rounded-full bg-current" />
      <span className="text-foreground">{children}</span>
    </span>
  );
}
