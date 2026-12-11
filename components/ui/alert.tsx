import { cn } from "@/lib/cn";

const TONES = {
  info: "border-info bg-info-soft text-info",
  success: "border-success bg-success-soft text-success",
  warning: "border-warning bg-warning-soft text-warning",
  danger: "border-danger bg-danger-soft text-danger",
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
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5"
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
        "grid grid-cols-[1rem_1fr] items-start gap-x-2 gap-y-2 rounded-box border px-4 py-3",
        TONES[tone],
        className,
      )}
    >
      <ToneIcon tone={tone} />
      <strong className="min-w-0 break-words">{title}</strong>
      {children && <div className="col-start-2 grid justify-items-start gap-2">{children}</div>}
    </div>
  );
}
