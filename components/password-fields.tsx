"use client";

import { Circle, CircleCheck, CircleX, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { PASSWORD_RULES, type NewPasswordErrors } from "@/lib/password";

/** Campo de senha com o botão de mostrar dentro dele. */
export function PasswordInput({
  toggleLabel = "Mostrar senha",
  className,
  ...props
}: React.ComponentProps<"input"> & { toggleLabel?: string }) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        {...props}
        type={shown ? "text" : "password"}
        // Visível, o campo vira texto: sem corretor nem maiúscula automática.
        autoCapitalize="none"
        spellCheck={false}
        className={cn("pr-12", className)}
      />
      <button
        type="button"
        aria-label={toggleLabel}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-box text-muted hover:text-foreground"
      >
        <Icon aria-hidden="true" size={20} />
      </button>
    </div>
  );
}

/** Cada critério com ícone e texto para leitor de tela, não só cor. */
function PasswordRequirements({
  id,
  password,
  failed,
}: {
  id: string;
  password: string;
  failed: boolean;
}) {
  return (
    <ul id={id} aria-label="Requisitos da senha" className="grid gap-0.5 text-sm">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.met(password);
        const Icon = met ? CircleCheck : failed ? CircleX : Circle;
        return (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-2",
              met ? "text-success" : failed ? "text-danger" : "text-muted",
            )}
          >
            <Icon aria-hidden="true" size={16} className="flex-none" />
            <span>
              {rule.label}
              <span className="sr-only">{met ? ": cumprido" : ": falta"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Senha nova, os critérios que ela precisa cumprir e a repetição. */
export function NewPasswordFields({
  labels: [label, confirmationLabel],
  placeholders,
  password,
  onChange,
  errors,
}: {
  labels: [string, string];
  placeholders?: [string, string];
  password: string;
  onChange: (password: string) => void;
  errors: NewPasswordErrors;
}) {
  const requirements = "password-requirements";

  return (
    <>
      <Field label={label} error={errors.password}>
        {(control) => (
          <PasswordInput
            {...control}
            aria-describedby={cn(control["aria-describedby"], requirements)}
            name="password"
            autoComplete="new-password"
            placeholder={placeholders?.[0]}
            value={password}
            onChange={(event) => onChange(event.target.value)}
            required
          />
        )}
      </Field>
      <PasswordRequirements id={requirements} password={password} failed={!!errors.password} />
      {/* Só muda quando a contagem muda, então o leitor de tela não fala a cada tecla. */}
      <p aria-live="polite" className="sr-only">
        {password &&
          `${PASSWORD_RULES.filter((rule) => rule.met(password)).length} de ${PASSWORD_RULES.length} requisitos cumpridos`}
      </p>
      <Field label={confirmationLabel} error={errors.confirmation}>
        {(control) => (
          <PasswordInput
            {...control}
            name="confirmation"
            autoComplete="new-password"
            placeholder={placeholders?.[1]}
            toggleLabel="Mostrar a repetição"
            required
          />
        )}
      </Field>
    </>
  );
}
