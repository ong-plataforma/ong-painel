import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShell } from "@/components/app-shell";
import type { Membership } from "@/lib/api/schemas";
import { membership, session } from "./factories";
import { navigation } from "./navigation";
import { renderWithApi } from "./render";

const aurora = membership();
const horizonte = membership({
  slug: "ong-horizonte",
  name: "ONG Exemplo Horizonte",
  role: "finance",
});

function open(ong: Membership, ongs = [ong], path = "animais") {
  navigation.pathname = `/${ong.slug}/${path}`;
  return renderWithApi(
    <AppShell session={session({ ongs })} ong={ong}>
      conteúdo
    </AppShell>,
  );
}

const items = () =>
  within(screen.getByRole("navigation", { name: "Seções" }))
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("menu do painel", () => {
  it("TC-UC003-03: ao trocar de ONG, o menu segue o perfil daquele vínculo", () => {
    const { unmount } = open(aurora, [aurora, horizonte]);
    expect(items()).toHaveLength(8);
    unmount();

    open(horizonte, [aurora, horizonte], "pix");
    expect(items()).toEqual(["Pix", "Campanhas"]);
  });

  it("Trocar de ONG só aparece para quem tem mais de uma", () => {
    const { unmount } = open(aurora, [aurora, horizonte]);
    expect(screen.getByRole("link", { name: "Trocar de ONG" })).toHaveAttribute("href", "/");
    unmount();

    open(aurora);
    expect(screen.queryByRole("link", { name: "Trocar de ONG" })).not.toBeInTheDocument();
  });

  it("em Titulares, só Titulares fica marcado como página atual", () => {
    open(aurora, [aurora], "interessados/titular");
    expect(screen.getByRole("link", { name: "Titulares" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Interessados" })).not.toHaveAttribute("aria-current");
  });

  it("a gaveta abre com o menu e o usuário, e fecha ao escolher uma seção", async () => {
    const { user } = open(aurora);
    await user.click(screen.getByRole("button", { name: "Abrir menu" }));

    const drawer = screen.getByRole("dialog", { name: "Menu" });
    expect(within(drawer).getByText("Marina Exemplo")).toBeInTheDocument();
    expect(within(drawer).getByText("Coordenação")).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Sair" })).toBeInTheDocument();

    await user.click(within(drawer).getByRole("link", { name: "Pix" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
