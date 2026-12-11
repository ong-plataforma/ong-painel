import { cn } from "@/lib/cn";

// Como no Figma: o tom fica na borda, no fundo e no ícone; o texto é o da página.
const TONES = {
  info: { box: "border-info bg-info-soft", icon: "text-info" },
  success: { box: "border-success bg-success-soft", icon: "text-success" },
  warning: { box: "border-warning bg-warning-soft", icon: "text-warning" },
  danger: { box: "border-danger bg-danger-soft", icon: "text-danger" },
};

// Cada tom tem o seu ícone, preenchido na cor do tom com o sinal em negativo
// (Figma, frame Aviso): a cor não é o único sinal.
const GLYPHS = {
  info: <path d="M8 7v4m0-6.5v.01" />,
  success: <path d="M5 8.2l2 2 4-4.4" />,
  warning: <path d="M8 4.5v4m0 2.5v.01" />,
  danger: <path d="M5.8 5.8l4.4 4.4m0-4.4l-4.4 4.4" />,
};

function ToneIcon({ tone }: { tone: keyof typeof TONES }) {
  return (
    <svg
      aria-hidden="true"
      width={20}
      height={20}
      viewBox="0 0 16 16"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("mt-0.5", TONES[tone].icon)}
    >
      <circle cx="8" cy="8" r="8" fill="currentColor" stroke="none" />
      <g stroke="var(--background)">{GLYPHS[tone]}</g>
    </svg>
  );
}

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
        "grid grid-cols-[1.25rem_1fr] items-start gap-x-3 gap-y-1 rounded-box border p-4 text-sm text-foreground",
        TONES[tone].box,
        className,
      )}
    >
      <ToneIcon tone={tone} />
      <strong className="min-w-0 font-medium break-words">{title}</strong>
      {children && <div className="col-start-2 grid justify-items-start gap-2">{children}</div>}
    </div>
  );
}
