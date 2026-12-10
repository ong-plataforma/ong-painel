import type { Membership } from "@/lib/api/schemas";
import { OngProvider } from "@/lib/session/ong";
import { membership } from "./factories";
import { navigation } from "./navigation";
import { renderWithApi } from "./render";

/** Renderiza uma tela dentro de uma ONG, com o perfil pedido. */
export function renderInOng(
  ui: React.ReactElement,
  extra: Partial<Membership> = {},
  params: Record<string, string> = {},
) {
  const ong = membership(extra);
  navigation.params = { slug: ong.slug, ...params };
  return renderWithApi(<OngProvider value={ong}>{ui}</OngProvider>);
}
