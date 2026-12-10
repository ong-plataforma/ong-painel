import { describe, expect, it } from "vitest";
import { canOpen, homeFor, menuFor } from "@/lib/session/permissions";
import { loginUrl, safeReturnPath } from "@/lib/session/redirect";

describe("permissões de tela", () => {
  it("o financeiro vê só Pix e campanhas", () => {
    expect(menuFor("finance").map((s) => s.path)).toEqual(["pix", "campanhas"]);
    expect(canOpen("finance", "interessados")).toBe(false);
    expect(canOpen("finance", "animais/novo")).toBe(false);
    expect(homeFor("ong-aurora", "finance")).toBe("/ong-aurora/pix");
  });

  it("direitos do titular são só da coordenação", () => {
    expect(canOpen("care", "interessados")).toBe(true);
    expect(canOpen("care", "interessados/titular")).toBe(false);
    expect(canOpen("coordinator", "interessados/titular")).toBe(true);
  });
});

describe("volta depois do login", () => {
  it.each(["https://mal.example", "//mal.example", "/\\mal.example", "/entrar", null])(
    "ignora %s",
    (path) => {
      expect(safeReturnPath(path)).toBe("/");
    },
  );

  it("guarda o caminho interno", () => {
    expect(loginUrl("/ong-aurora/pix", true)).toBe("/entrar?voltar=%2Fong-aurora%2Fpix&expirou=1");
    expect(loginUrl("/", false)).toBe("/entrar");
  });
});
