export const CONTENT_ID = "conteudo";

/** Quando o elemento focado some da tela, o foco volta ao conteúdo, não ao topo. */
export function focusContentIfLost(): void {
  // Guardado agora: o timer pode disparar depois de o ambiente (teste) ser desfeito.
  const page = document;
  // ponytail: espera fixa para o React e o diálogo terminarem de mexer no foco.
  setTimeout(() => {
    if (page.activeElement === page.body) {
      page.getElementById(CONTENT_ID)?.focus({ preventScroll: true });
    }
  }, 100);
}
