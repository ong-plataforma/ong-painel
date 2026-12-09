import { describe, expect, it } from "vitest";
import { formatPhone } from "@/lib/format";
import { animalSummary } from "@/lib/labels";
import { animal } from "./factories";

describe("formatação", () => {
  it("formata celular e fixo e deixa o resto como veio", () => {
    expect(formatPhone("41900000001")).toBe("(41) 90000-0001");
    expect(formatPhone("4133330000")).toBe("(41) 3333-0000");
    expect(formatPhone("123")).toBe("123");
  });

  it("resume o animal sem a idade quando não há", () => {
    expect(animalSummary(animal({ idade_aproximada: null }))).toBe("Cão · macho · porte médio");
  });
});
