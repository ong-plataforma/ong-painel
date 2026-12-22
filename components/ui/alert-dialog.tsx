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
  cancelLabel = "Cancelar",
  loadingLabel,
  destructive,
  confirmIcon,
  onConfirm,
  validate,
  form,
  initialFocus,
  hideError,
  confirmDisabled,
  onClose,
  children,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  /** Troque quando a própria ação já se chama "Cancelar". */
  cancelLabel?: string;
  loadingLabel: string;
  destructive?: boolean;
  /** Ícone do botão de confirmação; padrão: lixeira (perigo) ou check. */
  confirmIcon?: React.ReactNode;
  onConfirm: () => Promise<unknown>;
  /** Retorna falso para não confirmar (campo do diálogo incompleto). */
  validate?: () => boolean;
  /** Campos dentro de um formulário: Enter envia e o botão de confirmação é o submit. */
  form?: boolean;
  /** Campo que recebe o foco ao abrir, no lugar do botão Cancelar. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Quando o próprio conteúdo mostra o erro (ex.: 422 no campo), oculta o alerta padrão. */
  hideError?: boolean;
  confirmDisabled?: boolean;
  /** Chamado ao fechar, para o conteúdo do diálogo zerar seu estado. */
  onClose?: () => void;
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

  const body = (
    <>
      <AlertDialog.Title className="text-2xl font-semibold">{title}</AlertDialog.Title>
      <AlertDialog.Description className="wrap-anywhere text-muted">
        {description}
      </AlertDialog.Description>
      {!hideError && action.error && <Alert tone="danger" title={errorText(action.error)} />}
      {children}
      {/* Cancelar à esquerda e a ação à direita, como no Figma (Modal "Excluir este animal?"). */}
      <div className="flex flex-wrap justify-end gap-2">
        <AlertDialog.Cancel asChild>
          <Button variant="secondary" disabled={action.busy}>
            <X aria-hidden="true" size={16} />
            {cancelLabel}
          </Button>
        </AlertDialog.Cancel>
        <Button
          type={form ? "submit" : "button"}
          variant={destructive ? "destructive" : "primary"}
          disabled={confirmDisabled}
          loading={action.busy && loadingLabel}
          onClick={form ? undefined : confirm}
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
    </>
  );

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        // Com a ação em andamento não dá para desistir: o pedido já saiu.
        if (action.busy) return;
        setOpen(next);
        action.reset();
        if (!next) onClose?.();
      }}
    >
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-30 bg-overlay" />
        <AlertDialog.Content
          style={brandStyle(color)}
          className="ong-brand fixed top-1/2 left-1/2 z-30 grid max-h-[90dvh] w-[min(480px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-box border border-border bg-surface p-6 shadow-xl"
          onOpenAutoFocus={
            initialFocus
              ? (event) => {
                  event.preventDefault();
                  initialFocus.current?.focus();
                }
              : undefined
          }
        >
          {form ? (
            <form
              noValidate
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void confirm();
              }}
            >
              {body}
            </form>
          ) : (
            body
          )}
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
