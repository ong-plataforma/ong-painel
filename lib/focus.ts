export const CONTENT_ID = "conteudo";

/** Quando o elemento focado some da tela, o foco volta ao conteúdo, não ao topo. */
export function focusContentIfLost(): void {
  // ponytail: espera fixa para o React e o diálogo terminarem de mexer no foco.
  setTimeout(() => {
    if (document.activeElement === document.body) {
      document.getElementById(CONTENT_ID)?.focus({ preventScroll: true });
    }
  }, 100);
}
