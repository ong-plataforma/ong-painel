import { describe, expect, it } from "vitest";
import { canOpen, homeFor, menuFor } from "@/lib/session/permissions";
import { loginUrl, safeReturnPath } from "@/lib/session/redirect";

describe("permissões de tela", () => {
  it("o financeiro vê só Pix e campanhas", () => {
    expect(menuFor("financeiro").map((s) => s.path)).toEqual(["pix", "campanhas"]);
    expect(canOpen("financeiro", "interessados")).toBe(false);
    expect(canOpen("financeiro", "animais/novo")).toBe(false);
    expect(homeFor("ong-aurora", "financeiro")).toBe("/ong-aurora/pix");
  });

  it("direitos do titular são só da coordenação", () => {
    expect(canOpen("cuidado", "interessados")).toBe(true);
    expect(canOpen("cuidado", "interessados/titular")).toBe(false);
    expect(canOpen("coordenacao", "interessados/titular")).toBe(true);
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
