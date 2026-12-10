"use client";

import { RefreshCw } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useRef, useSyncExternalStore } from "react";
import { LogoutButton } from "@/components/app-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/action";
import { lastActivityAt } from "@/lib/api/client";
import type { Session } from "@/lib/api/schemas";
import { cn } from "@/lib/cn";
import { brandStyle } from "@/lib/contraste";
import { useAuthActions } from "@/lib/session/session";

const WARN_MINUTES = 5;

// Comparar com o relógio a cada segundo resiste a aba em segundo plano e a computador suspenso.
function everySecond(tick: () => void) {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}

/**
 * Aviso antes de a sessão expirar por inatividade (P-T15). Passado o prazo, quem
 * encerra é a API: a próxima chamada recebe 401 e leva à entrada.
 */
export function SessionWarning({ session, color }: { session: Session; color?: string }) {
  const { renew } = useAuthActions();
  const action = useAction();
  const previousFocus = useRef<HTMLElement | null>(null);
  const minutes = useSyncExternalStore(
    everySecond,
    () => {
      const left = lastActivityAt() + session.expires_in_seconds * 1000 - Date.now();
      return left > WARN_MINUTES * 60_000 ? null : Math.max(1, Math.ceil(left / 60_000));
    },
    () => null,
  );

  return (
    // Fechar (Continuar ou Esc) renova a sessão; o diálogo some quando o prazo reinicia.
    <AlertDialog.Root
      open={minutes !== null}
      onOpenChange={(open) => !open && !action.busy && action.run(renew)}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <AlertDialog.Content
          // O portal sai da subárvore .ong-brand: o diálogo recebe a cor da ONG de novo.
          style={color ? brandStyle(color) : undefined}
          className={cn(
            "fixed top-1/2 left-1/2 z-40 grid max-h-[90dvh] w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 gap-3 overflow-y-auto rounded-box border border-border bg-surface p-4 shadow-xl",
            color && "ong-brand",
          )}
          // Sem botão que abre o diálogo, o foco de antes é guardado aqui.
          onOpenAutoFocus={() => (previousFocus.current = document.activeElement as HTMLElement)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            previousFocus.current?.focus();
          }}
        >
          <AlertDialog.Title className="text-xl font-semibold">
            Sua sessão vai expirar
          </AlertDialog.Title>
          <AlertDialog.Description>
            {minutes === 1 ? "Falta 1 minuto." : `Faltam ${minutes} minutos.`} Continue para não
            perder o que está fazendo.
          </AlertDialog.Description>
          {action.error && (
            <Alert tone="danger" title="Não foi possível continuar.">
              <p>Confira a conexão e tente de novo.</p>
            </Alert>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <LogoutButton variant="secondary" />
            <AlertDialog.Cancel asChild>
              <Button loading={action.busy && "Renovando…"}>
                <RefreshCw aria-hidden="true" size={16} />
                Continuar
              </Button>
            </AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
