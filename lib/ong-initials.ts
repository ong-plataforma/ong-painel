/**
 * Iniciais da ONG para a linha de escolha (Figma T03): primeira letra da primeira
 * e da última palavra. "Patas do Vale" vira "PV"; "Amigos do Bichinho" vira "AB".
 */
export function ongInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toLocaleUpperCase("pt-BR");
}
