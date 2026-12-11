import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import { cn } from "@/lib/cn";

const TONES = {
  info: "border-info bg-info-soft text-info",
  success: "border-success bg-success-soft text-success",
  warning: "border-warning bg-warning-soft text-warning",
  danger: "border-danger bg-danger-soft text-danger",
};

// Cada tom tem o seu ícone: a cor não é o único sinal (Figma, frame Aviso).
const ICONS = {
  info: Info,
  success: CircleCheck,
  warning: CircleAlert,
  danger: CircleX,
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
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "grid grid-cols-[1rem_1fr] items-start gap-x-2 gap-y-2 rounded-box border px-4 py-3",
        TONES[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" size={16} className="mt-0.5" />
      <strong className="min-w-0 break-words">{title}</strong>
      {children && <div className="col-start-2 grid justify-items-start gap-2">{children}</div>}
    </div>
  );
}
