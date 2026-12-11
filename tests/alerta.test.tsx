import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { renderInOng } from "./ong";

describe("ícones de aviso e de diálogo", () => {
  it("o aviso traz um ícone escondido de leitor de tela, com o mesmo nome", () => {
    const { container } = renderInOng(<Alert tone="danger" title="Não foi possível salvar" />);

    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível salvar");
  });

  it("os botões do diálogo levam ícones e mantêm o nome acessível", async () => {
    const { user } = renderInOng(
      <ConfirmDialog
        trigger={<button>Excluir animal</button>}
        title="Excluir este animal?"
        description="Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        loadingLabel="Excluindo…"
        destructive
        onConfirm={async () => undefined}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Excluir animal" }));

    const cancel = await screen.findByRole("button", { name: "Cancelar" });
    const confirm = screen.getByRole("button", { name: "Excluir" });
    expect(cancel.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(confirm.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
