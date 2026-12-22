import { describe, expect, it } from "vitest";
import {
  accentForeground,
  adjustedThemes,
  brandStyle,
  contrastRatio,
  deriveBrand,
  safeColor,
  type Theme,
} from "@/lib/contraste";

const SURFACES: Record<Theme, { page: string; surface: string }> = {
  light: { page: "#fafafa", surface: "#ffffff" },
  dark: { page: "#0a0a0a", surface: "#111111" },
};

describe("cor da ONG (ADR-0008)", () => {
  it.each([
    "#000000",
    "#18181b",
    "#ffffff",
    "#fafafa",
    "#0f766e",
    "#2f7d5b",
    "#b45309",
    "#c2410c",
    "#facc15",
    "#767676",
    "#787878",
    "#ff0000",
  ])("garante contraste em todos os papéis derivados para %s nos dois temas", (color) => {
    expect(contrastRatio(color, accentForeground(color))).toBeGreaterThanOrEqual(4.5);

    for (const theme of ["light", "dark"] as const) {
      const palette = deriveBrand(color, theme);
      const ref = SURFACES[theme];

      expect(palette.accent).toBe(color);
      expect(contrastRatio(palette.accent, palette.onAccent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.accentHover, palette.onAccent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.accentPressed, palette.onAccent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.accentBorder, ref.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(palette.focusRing, ref.page)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(palette.focusRing, ref.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(palette.accentText, ref.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(palette.accentText, palette.accentSoft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("bate com os tokens aprovados no Figma para Patas do Vale, Lar dos Bigodes e Teste claro", () => {
    expect(deriveBrand("#2f7d5b", "light")).toEqual({
      accent: "#2f7d5b",
      onAccent: "#ffffff",
      accentHover: "#296e50",
      accentPressed: "#256247",
      accentSoft: "#e6efeb",
      accentBorder: "#2f7d5b",
      focusRing: "#2f7d5b",
      accentText: "#2e7858",
    });

    expect(deriveBrand("#2f7d5b", "dark")).toEqual({
      accent: "#2f7d5b",
      onAccent: "#ffffff",
      accentHover: "#296e50",
      accentPressed: "#256247",
      accentSoft: "#16241e",
      accentBorder: "#2f7d5b",
      focusRing: "#2f7d5b",
      accentText: "#549478",
    });

    expect(deriveBrand("#c2410c", "dark")).toEqual({
      accent: "#c2410c",
      onAccent: "#ffffff",
      accentHover: "#ab390b",
      accentPressed: "#973309",
      accentSoft: "#311a10",
      accentBorder: "#c2410c",
      focusRing: "#c2410c",
      accentText: "#cf6d45",
    });

    expect(deriveBrand("#facc15", "light")).toEqual({
      accent: "#facc15",
      onAccent: "#0a0a0a",
      accentHover: "#fbd231",
      accentPressed: "#fbd748",
      accentSoft: "#fef9e3",
      accentBorder: "#ad8e11",
      focusRing: "#ad8e11",
      accentText: "#876f10",
    });

    expect(deriveBrand("#facc15", "dark")).toEqual({
      accent: "#facc15",
      onAccent: "#0a0a0a",
      accentHover: "#fbd231",
      accentPressed: "#fbd748",
      accentSoft: "#3b3312",
      accentBorder: "#facc15",
      focusRing: "#facc15",
      accentText: "#facc15",
    });
  });

  it("inverte direção de hover e pressed em bases extremas (preto/branco)", () => {
    expect(deriveBrand("#18181b", "light")).toMatchObject({
      accentHover: "#4b4b4d",
      accentPressed: "#626264",
    });
    expect(deriveBrand("#fafafa", "dark")).toMatchObject({
      accentHover: "#c3c3c3",
      accentPressed: "#aaaaaa",
    });
  });

  it("expoe variáveis para ambos os temas em brandStyle", () => {
    const vars = brandStyle("#2f7d5b");
    expect(vars["--brand-accent"]).toBe("#2f7d5b");
    expect(vars["--brand-accent-soft-light"]).toBe("#e6efeb");
    expect(vars["--brand-accent-soft-dark"]).toBe("#16241e");
    expect(vars["--brand-accent-text-light"]).toBe("#2e7858");
    expect(vars["--brand-accent-text-dark"]).toBe("#549478");
  });

  it("cai no padrão com valor que não é uma cor", () => {
    expect(safeColor("red; background:url(//x)")).toBe("#0f766e");
    expect(safeColor(null)).toBe("#0f766e");
  });
});

describe("adjustedThemes (UC007 A5)", () => {
  it("aponta só o tema em que a cor-base não serve para texto, borda ou foco", () => {
    expect(adjustedThemes("#0f766e")).toEqual(["dark"]);
    expect(adjustedThemes("#ffff00")).toEqual(["light"]);
    expect(adjustedThemes("#2f7d5b")).toEqual(["light", "dark"]);
  });
});
