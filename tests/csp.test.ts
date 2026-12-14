import { describe, expect, it } from "vitest";
import { buildCsp } from "@/lib/csp";

describe("buildCsp", () => {
  it("allows the API origin and the photos origin", () => {
    const csp = buildCsp("http://localhost:8000/x", "https://pub-abc.r2.dev");
    expect(csp).toContain("connect-src 'self' http://localhost:8000;");
    expect(csp).toContain(
      "img-src 'self' data: blob: http://localhost:8000 https://pub-abc.r2.dev;",
    );
  });

  it("adds the extra image origins once, without repeating the API origin", () => {
    const csp = buildCsp(
      "http://localhost:8000",
      "http://localhost:8000",
      "https://pub-abc.r2.dev",
      "https://pub-abc.r2.dev",
    );
    expect(csp).toContain(
      "img-src 'self' data: blob: http://localhost:8000 https://pub-abc.r2.dev;",
    );
  });

  it("talks only to the panel when the API url is empty", () => {
    const csp = buildCsp("", "https://pub-abc.r2.dev");
    expect(csp).toContain("connect-src 'self';");
    expect(csp).toContain("img-src 'self' data: blob: https://pub-abc.r2.dev;");
  });
});
