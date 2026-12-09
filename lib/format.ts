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

export function digits(value: string): string {
  return value.replace(/\D/g, "");
}

/** (DD) NNNNN-NNNN; o que não tiver 10 ou 11 dígitos fica como veio. */
export function formatPhone(value: string): string {
  const match = digits(value).match(/^(\d{2})(\d{4,5})(\d{4})$/);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : value;
}
