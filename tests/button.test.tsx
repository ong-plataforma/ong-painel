import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";

describe("botão carregando", () => {
  it("mantém o foco e não envia de novo, por clique ou Enter", async () => {
    const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={submit}>
        <input aria-label="Campo" />
        <Button type="submit" loading="Salvando…">
          Salvar
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Salvando…" });

    await user.click(button);
    await user.type(screen.getByLabelText("Campo"), "x{Enter}");
    button.focus();

    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
    expect(submit).not.toHaveBeenCalled();
  });
});
