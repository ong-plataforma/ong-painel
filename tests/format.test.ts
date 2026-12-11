import { describe, expect, it } from "vitest";
import { percent } from "@/components/campaign-progress";
import {
  formatPhone,
  formatPixKey,
  invitationSentAt,
  moneyInput,
  parseMoney,
  timeAgo,
} from "@/lib/format";
import { animalBadge, animalSummary } from "@/lib/labels";
import { animal } from "./factories";

describe("formatação", () => {
  it("formata celular e fixo e deixa o resto como veio", () => {
    expect(formatPhone("41900000001")).toBe("(41) 90000-0001");
    expect(formatPhone("4133330000")).toBe("(41) 3333-0000");
    expect(formatPhone("123")).toBe("123");
  });

  it("resume o animal sem a idade quando não há", () => {
    expect(animalSummary(animal({ approximate_age: null }))).toBe("Cachorro · macho · porte médio");
  });

  it("formata o tempo decorrido em dias", () => {
    const now = Date.parse("2026-12-11T12:00:00Z");
    expect(timeAgo("2026-12-11T08:00:00Z", now)).toBe("hoje");
    expect(timeAgo("2026-12-10T12:00:00Z", now)).toBe("há 1 dia");
    expect(timeAgo("2026-12-06T12:00:00Z", now)).toBe("há 5 dias");
    expect(timeAgo("2026-09-10T12:00:00Z", now)).toBe("há 3 meses");
  });

  it("mostra o selo de publicação antes de publicado e o status depois", () => {
    expect(animalBadge(animal({ publication: "draft", status: "available" }))).toEqual({
      label: "Rascunho",
      tone: "neutral",
    });
    expect(animalBadge(animal({ publication: "review", status: "available" }))).toEqual({
      label: "Em análise",
      tone: "warning",
    });
    expect(animalBadge(animal({ publication: "published", status: "adopted" }))).toEqual({
      label: "Adotado",
      tone: "info",
    });
  });
});

describe("dinheiro e Pix", () => {
  it.each([
    ["1.250,00", 125000],
    ["R$ 1.250", 125000],
    ["1250,5", 125050],
    ["0,07", 7],
    ["0", 0],
  ])("lê %s como %d centavos", (text, cents) => {
    expect(parseMoney(text)).toBe(cents);
  });

  // "1250.50" seria lido como cento e vinte e cinco mil: melhor recusar.
  it.each(["", "abc", "1250.50", "1,234", "-1"])("recusa %j", (text) => {
    expect(parseMoney(text)).toBeNull();
  });

  it("preenche o campo no formato que ele aceita", () => {
    expect(parseMoney(moneyInput(123456789))).toBe(123456789);
  });

  it("não mostra 100% antes de a meta ser alcançada", () => {
    expect(percent(125000, 300000)).toBe(42);
    expect(percent(99999, 100000)).toBe(99);
    expect(percent(100000, 100000)).toBe(100);
    expect(percent(150000, 100000)).toBe(150);
  });

  it("pontua o CNPJ e deixa a chave aleatória como está", () => {
    expect(formatPixKey("11222333000181")).toBe("11.222.333/0001-81");
    expect(formatPixKey("00000000-0000-4000-8000-000000000002")).toBe(
      "00000000-0000-4000-8000-000000000002",
    );
  });
});

describe("convite enviado", () => {
  // O convite vale 7 dias: o envio é expires_at menos 7 dias (Figma T09: "enviado há 2 dias").
  it("recua 7 dias a partir de expires_at", () => {
    expect(invitationSentAt("2026-12-15T12:00:00Z")).toBe("2026-12-08T12:00:00.000Z");
  });

  it("mostra há quantos dias o convite foi enviado", () => {
    const now = Date.parse("2026-12-11T12:00:00Z");
    expect(timeAgo(invitationSentAt("2026-12-15T12:00:00Z"), now)).toBe("há 3 dias");
    expect(timeAgo(invitationSentAt("2026-12-17T12:00:00Z"), now)).toBe("há 1 dia");
  });
});
