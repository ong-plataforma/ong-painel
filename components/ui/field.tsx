"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

type ControlProps = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/** Rótulo, ajuda e erro ligados ao controle. */
export function Field({
  label,
  help,
  error,
  className,
  children,
}: {
  label: string;
  help?: React.ReactNode;
  error?: string;
  className?: string;
  children: (control: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  // Como nos quadros: o erro toma o lugar da ajuda.
  const hint = error ? null : help;
  const describedBy = error ? `${id}-error` : hint ? `${id}-help` : undefined;

  return (
    <div className={cn("group grid min-w-0 gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium group-has-[:disabled]:text-muted">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && (
        <p id={`${id}-help`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {/* `alert`: o erro é anunciado mesmo quando o foco não muda de lugar. */}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
