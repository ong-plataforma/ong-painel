const DEFAULT_ACCENT = "#0f766e";

/** Cor da ONG validada, para nunca levar texto arbitrário a `style`. */
export function safeColor(color: string | null | undefined): string {
  return color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : DEFAULT_ACCENT;
}

/** Luminância relativa (WCAG 2.x) de uma cor `#rrggbb`. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Preto ou branco, o que tiver mais contraste sobre a cor (DESIGN.md §3.1). */
export function accentForeground(color: string): "#000000" | "#ffffff" {
  const l = luminance(safeColor(color));
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

export function accentStyle(color: string | null | undefined): Record<string, string> {
  const accent = safeColor(color);
  return { "--accent": accent, "--accent-foreground": accentForeground(accent) };
}
