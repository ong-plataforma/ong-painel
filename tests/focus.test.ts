// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { focusContentIfLost } from "@/lib/focus";

describe("focusContentIfLost", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<main id="conteudo" tabindex="-1"><button>Salvar</button></main>';
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("leva o foco perdido ao conteúdo e deixa em paz o foco que existe", () => {
    focusContentIfLost();
    vi.runAllTimers();
    expect(document.activeElement?.id).toBe("conteudo");

    const button = document.querySelector("button")!;
    button.focus();
    focusContentIfLost();
    vi.runAllTimers();
    expect(document.activeElement).toBe(button);
  });

  // Regressão: no CI o timer disparou com o ambiente já desfeito.
  it("não falha se o timer disparar sem `document` global", () => {
    focusContentIfLost();
    vi.stubGlobal("document", undefined);

    expect(() => vi.runAllTimers()).not.toThrow();
  });
});
