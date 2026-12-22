export const DEFAULT_ACCENT = "#0f766e";

export type Theme = "light" | "dark";

export type BrandPalette = {
  accent: string;
  accentHover: string;
  accentPressed: string;
  accentSoft: string;
  accentBorder: string;
  focusRing: string;
  accentText: string;
  onAccent: "#0a0a0a" | "#000000" | "#ffffff";
};

const THEME_REF: Record<Theme, { page: string; surface: string; text: string; softMix: number }> = {
  light: { page: "#fafafa", surface: "#ffffff", text: "#0a0a0a", softMix: 0.88 },
  dark: { page: "#0a0a0a", surface: "#111111", text: "#fafafa", softMix: 0.82 },
};

/** Cor da ONG validada, para nunca levar texto arbitrário a `style`. */
export function safeColor(color: string | null | undefined): string {
  return color && /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : DEFAULT_ACCENT;
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

function mix(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const weightA = 1 - weightB;
  return rgbToHex([
    ar * weightA + br * weightB,
    ag * weightA + bg * weightB,
    ab * weightA + bb * weightB,
  ]);
}

/** Luminância relativa (WCAG 2.x) de uma cor `#rrggbb`. */
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const channel = v / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores `#rrggbb`. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function stepToward(base: string, target: string, ok: (candidate: string) => boolean): string {
  for (let pct = 0; pct <= 100; pct += 2) {
    const candidate = mix(base, target, pct / 100);
    if (ok(candidate)) return candidate;
  }
  return target;
}

/**
 * `#0a0a0a` ou `#ffffff`, o de maior contraste sobre a cor-base (ADR-0008).
 * Se uma cor intermediária ficar abaixo de 4,5:1 com ambos, cai em `#000000`
 * (que garante pelo menos 4,58:1 contra qualquer cor).
 */
export function accentForeground(
  color: string | null | undefined,
): "#0a0a0a" | "#000000" | "#ffffff" {
  const base = safeColor(color);
  const againstDark = contrastRatio(base, "#0a0a0a");
  const againstWhite = contrastRatio(base, "#ffffff");
  if (Math.max(againstDark, againstWhite) < 4.5) return "#000000";
  return againstDark >= againstWhite ? "#0a0a0a" : "#ffffff";
}

/**
 * Deriva todos os papéis da cor da ONG para um tema (ADR-0008 / design-system.md).
 * A cor-base nunca é alterada; apenas os papéis derivados se ajustam ao contraste.
 */
export function deriveBrand(color: string | null | undefined, theme: Theme): BrandPalette {
  const accent = safeColor(color);
  const ref = THEME_REF[theme];
  const onAccent = accentForeground(accent);

  const towardDark = onAccent === "#ffffff";
  let target = towardDark ? "#000000" : "#ffffff";
  let hoverPct = 12;
  let pressedPct = 22;

  // Base já muito escura ou muito clara: inverte a direção para hover/pressed serem visíveis.
  if (Math.abs(luminance(mix(accent, target, 0.12)) - luminance(accent)) < 0.01) {
    target = towardDark ? "#ffffff" : "#000000";
    hoverPct = 22;
    pressedPct = 32;
  }

  const shift = (maxPct: number) => {
    for (let pct = maxPct; pct >= 0; pct -= 2) {
      const candidate = mix(accent, target, pct / 100);
      if (contrastRatio(candidate, onAccent) >= 4.5) return candidate;
    }
    return accent;
  };

  const accentHover = shift(hoverPct);
  const accentPressed = shift(pressedPct);
  const accentSoft = mix(accent, ref.surface, ref.softMix);
  const accentBorder = stepToward(accent, ref.text, (c) => contrastRatio(c, ref.surface) >= 3);
  const focusRing = stepToward(
    accent,
    ref.text,
    (c) => contrastRatio(c, ref.page) >= 3 && contrastRatio(c, ref.surface) >= 3,
  );
  const accentText = stepToward(
    accent,
    ref.text,
    (c) => contrastRatio(c, ref.surface) >= 4.5 && contrastRatio(c, accentSoft) >= 4.5,
  );

  return {
    accent,
    accentHover,
    accentPressed,
    accentSoft,
    accentBorder,
    focusRing,
    accentText,
    onAccent,
  };
}

/**
 * Variáveis CSS para a classe `.ong-brand`: entrega os papéis derivados nos dois
 * temas para o CSS alternar via `prefers-color-scheme` (ou `.theme-light`/`.theme-dark`)
 * sem piscar nem divergir na hidratação.
 */
export function brandStyle(color: string | null | undefined): Record<string, string> {
  const light = deriveBrand(color, "light");
  const dark = deriveBrand(color, "dark");

  return {
    "--brand-accent": light.accent,
    "--brand-accent-hover": light.accentHover,
    "--brand-accent-pressed": light.accentPressed,
    "--brand-accent-foreground": light.onAccent,
    "--brand-accent-soft-light": light.accentSoft,
    "--brand-accent-soft-dark": dark.accentSoft,
    "--brand-accent-border-light": light.accentBorder,
    "--brand-accent-border-dark": dark.accentBorder,
    "--brand-focus-ring-light": light.focusRing,
    "--brand-focus-ring-dark": dark.focusRing,
    "--brand-accent-text-light": light.accentText,
    "--brand-accent-text-dark": dark.accentText,
  };
}

/** Temas em que texto, borda ou foco precisaram sair da cor-base (UC007 A5). */
export function adjustedThemes(color: string): Theme[] {
  return (["light", "dark"] as const).filter((theme) => {
    const { accent, accentText, accentBorder, focusRing } = deriveBrand(color, theme);
    return [accentText, accentBorder, focusRing].some((role) => role !== accent);
  });
}
