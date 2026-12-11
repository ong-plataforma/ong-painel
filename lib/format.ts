// Datas no fuso do navegador; a API envia UTC.
const date = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} ${time.format(new Date(iso))}`;
}

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always" });

/** O convite vale 7 dias (ong-api, app/Support/Invitations.php:32); a API só envia expires_at. */
const INVITATION_DAYS_MS = 7 * 86_400_000;

/** Data de envio do convite: expires_at menos a validade de 7 dias. */
export function invitationSentAt(expiresAt: string): string {
  return new Date(new Date(expiresAt).getTime() - INVITATION_DAYS_MS).toISOString();
}

/** "há 5 dias", a partir de 60 dias "há 3 meses"; menos de um dia é "hoje". */
export function timeAgo(iso: string, now = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "hoje";
  return days < 60
    ? relative.format(-days, "day")
    : relative.format(-Math.floor(days / 30), "month");
}

export function digits(value: string): string {
  return value.replace(/\D/g, "");
}

/** (DD) NNNNN-NNNN; o que não tiver 10 ou 11 dígitos fica como veio. */
export function formatPhone(value: string): string {
  const match = digits(value).match(/^(\d{2})(\d{4,5})(\d{4})$/);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : value;
}

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** A API usa centavos. */
export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

/** "1.250,00" vira 125000. Devolve null para o que não for um valor em reais. */
export function parseMoney(value: string): number | null {
  const clean = value.replace(/R\$|\s/g, "");
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean.replace(/\./g, "").replace(",", ".")) * 100);
}

/** Valor para preencher um campo: sem "R$". */
export function moneyInput(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
}

/** CNPJ com pontuação; chave aleatória como veio. */
export function formatPixKey(key: string): string {
  return key.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}
