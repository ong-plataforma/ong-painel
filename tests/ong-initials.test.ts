import { describe, expect, it } from "vitest";
import { ongInitials } from "@/lib/ong-initials";

describe("ongInitials", () => {
  it("usa a primeira e a última palavra, como nas linhas do Figma (T03)", () => {
    expect(ongInitials("Patas do Vale")).toBe("PV");
    expect(ongInitials("Lar dos Bigodes")).toBe("LB");
    expect(ongInitials("Amigos do Bichinho")).toBe("AB");
  });

  it("aceita uma palavra só e espaços extras", () => {
    expect(ongInitials("Abrigo")).toBe("A");
    expect(ongInitials("  Patas   do  Vale ")).toBe("PV");
    expect(ongInitials("")).toBe("");
  });
});
