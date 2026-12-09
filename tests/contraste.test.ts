import { describe, expect, it } from "vitest";
import { accentForeground, safeColor } from "@/lib/contraste";

const ratio = (a: string, b: string) => {
  const l = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [l(a), l(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("cor da ONG", () => {
  it.each(["#000000", "#ffffff", "#0f766e", "#b45309", "#facc15", "#767676", "#ff0000"])(
    "o texto sobre %s tem pelo menos 4,5:1",
    (color) => {
      expect(ratio(color, accentForeground(color))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("cai no padrão com valor que não é uma cor", () => {
    expect(safeColor("red; background:url(//x)")).toBe("#0f766e");
    expect(safeColor(null)).toBe("#0f766e");
  });
});
