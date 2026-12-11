/** A mesma regra da API (`Password` no contrato). */
export const PASSWORD_RULES: { label: string; met: (password: string) => boolean }[] = [
  // `[...]` conta caracteres, como a API; `length` contaria um emoji como dois.
  { label: "Ao menos 8 caracteres", met: (password) => [...password].length >= 8 },
  { label: "Ao menos uma letra", met: (password) => /\p{L}/u.test(password) },
  { label: "Ao menos um número", met: (password) => /\p{N}/u.test(password) },
];

/** Limite do bcrypt, em bytes: letra acentuada ocupa mais de um. */
const MAX_BYTES = 72;

export type NewPasswordErrors = { password?: string; confirmation?: string };

export function checkNewPassword(password: string, confirmation: string): NewPasswordErrors {
  return {
    password: !PASSWORD_RULES.every((rule) => rule.met(password))
      ? "Erro: a senha não cumpre os requisitos"
      : new TextEncoder().encode(password).length > MAX_BYTES
        ? "Erro: a senha é longa demais. Use uma menor."
        : undefined,
    confirmation: password === confirmation ? undefined : "Erro: as senhas não coincidem",
  };
}
