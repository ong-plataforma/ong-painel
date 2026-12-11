import { cn } from "@/lib/cn";

const TONES = {
  info: "border-info bg-info-soft text-info",
  success: "border-success bg-success-soft text-success",
  warning: "border-warning bg-warning-soft text-warning",
  danger: "border-danger bg-danger-soft text-danger",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "grid justify-items-start gap-2 rounded-box border px-4 py-3",
        TONES[tone],
        className,
      )}
    >
      <strong>{title}</strong>
      {children}
    </div>
  );
}
