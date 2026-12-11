"use client";

import { Check, Trash2, X } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorText, useAction } from "@/lib/action";
import { brandStyle } from "@/lib/contraste";
import { useOng } from "@/lib/session/ong";

/**
 * Confirmação antes de apagar, remover ou publicar uma consequência. Prende o
 * foco e o devolve ao botão que abriu. Só fecha se `onConfirm` der certo.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  loadingLabel,
  destructive,
  confirmIcon,
  onConfirm,
  validate,
  children,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  loadingLabel: string;
  destructive?: boolean;
  /** Ícone do botão de confirmação; padrão: lixeira (perigo) ou check. */
  confirmIcon?: React.ReactNode;
  onConfirm: () => Promise<unknown>;
  /** Retorna falso para não confirmar (campo do diálogo incompleto). */
  validate?: () => boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const action = useAction();
  // O portal sai da subárvore .ong-brand: o diálogo recebe a cor da ONG de novo.
  const { color } = useOng();

  async function confirm() {
    if (validate && !validate()) return;
    if (await action.run(onConfirm)) setOpen(false);
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        // Com a ação em andamento não dá para desistir: o pedido já saiu.
        if (action.busy) return;
        setOpen(next);
        action.reset();
      }}
    >
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-30 bg-overlay" />
        <AlertDialog.Content
          style={brandStyle(color)}
          className="ong-brand fixed top-1/2 left-1/2 z-30 grid max-h-[90dvh] w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 gap-3 overflow-y-auto rounded-box border border-border bg-surface p-4 shadow-xl"
        >
          <AlertDialog.Title className="text-xl font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          {action.error && <Alert tone="danger" title={errorText(action.error)} />}
          {children}
          {/* Cancelar à esquerda e a ação à direita, como no Figma (Modal "Excluir este animal?"). */}
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" disabled={action.busy}>
                <X aria-hidden="true" size={16} />
                Cancelar
              </Button>
            </AlertDialog.Cancel>
            <Button
              variant={destructive ? "destructive" : "primary"}
              loading={action.busy && loadingLabel}
              onClick={confirm}
            >
              {confirmIcon ??
                (destructive ? (
                  <Trash2 aria-hidden="true" size={16} />
                ) : (
                  <Check aria-hidden="true" size={16} />
                ))}
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
