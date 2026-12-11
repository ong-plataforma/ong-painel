import { describe, expect, it } from "vitest";
import { checkNewPassword } from "@/lib/password";

const ok = (password: string) => checkNewPassword(password, password).password === undefined;

describe("regra da senha", () => {
  it.each([
    ["abcdefg1", true],
    ["abcdef1", false], // 7 caracteres
    ["abcdefgh", false], // sem número
    ["12345678", false], // sem letra
    ["ááááááá1", true], // letra acentuada conta
    ["😀😀😀a1", false], // 5 caracteres, apesar de length 8
    [`${"a".repeat(71)}1`, true], // 72 bytes
    [`${"a".repeat(72)}1`, false], // 73 bytes
    [`${"á".repeat(35)}a1`, true], // 37 caracteres, 72 bytes
    [`${"á".repeat(36)}1`, false], // 37 caracteres, 73 bytes
  ])("%s vale: %s", (password, expected) => {
    expect(ok(password)).toBe(expected);
  });

  it("exige a repetição igual", () => {
    expect(checkNewPassword("abcdefg1", "abcdefg2").confirmation).toBeDefined();
  });
});
