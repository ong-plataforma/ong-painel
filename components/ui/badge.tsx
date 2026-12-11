import { cn } from "@/lib/cn";

const TONES = {
  neutral: "bg-neutral-soft text-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

export function Badge({
  tone = "neutral",
  dot,
  children,
}: {
  tone?: keyof typeof TONES;
  /** Selo com ponto: contorno e ponto na cor do tom, texto na cor normal. */
  dot?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full border border-border px-3 py-1 text-xs font-medium",
        TONES[tone],
        dot &&
          (tone === "neutral"
            ? "inline-flex items-center gap-2 border-border-strong text-muted"
            : "inline-flex items-center gap-2 border-current"),
      )}
    >
      {dot && <span aria-hidden="true" className="size-2 flex-none rounded-full bg-current" />}
      {dot ? <span className="text-foreground">{children}</span> : children}
    </span>
  );
}
