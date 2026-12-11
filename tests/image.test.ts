import { afterEach, describe, expect, it, vi } from "vitest";
import { fitPhoto, targetSize } from "@/lib/image";

const MB = 1024 * 1024;

describe("targetSize", () => {
  it.each([
    ["foto de 25 MP", 5000, 5000, MB],
    ["arquivo de 10 MB", 4000, 3000, 10 * MB],
  ])("deixa passar %s", (_, width, height, bytes) => {
    expect(targetSize(width, height, bytes)).toBeNull();
  });

  it.each([
    ["foto de 48 MP", 8000, 6000, MB, { width: 4000, height: 3000 }],
    // Regressão: um PNG com nome .jpg passava como JPEG e a API recusava.
    ["foto de 27 MP", 6000, 4500, MB, { width: 4000, height: 3000 }],
    ["lado acima de 10.000", 12000, 1000, MB, { width: 4000, height: 333 }],
    // Pequena em pixels e grande em bytes: só recomprime.
    ["arquivo de 11 MB", 3000, 2000, 11 * MB, { width: 3000, height: 2000 }],
  ])("reduz %s", (_, width, height, bytes, expected) => {
    expect(targetSize(width, height, bytes)).toEqual(expected);
  });
});

describe("fitPhoto", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const file = new File(["x"], "foto.png", { type: "image/png" });
  const bitmap = (width: number, height: number) =>
    vi.stubGlobal("createImageBitmap", async () => ({ width, height, close: () => {} }));

  it("devolve o original quando o navegador não decodifica", async () => {
    vi.stubGlobal("createImageBitmap", async () => Promise.reject(new Error("formato")));
    expect(await fitPhoto(file)).toBe(file);
  });

  it("devolve o original quando já cabe", async () => {
    bitmap(800, 600);
    expect(await fitPhoto(file)).toBe(file);
  });

  it("troca a foto grande por um JPEG menor", async () => {
    bitmap(8000, 6000);
    const draw = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      fillRect: () => {},
      drawImage: draw,
    } as unknown as ReturnType<HTMLCanvasElement["getContext"]>);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) =>
      done(new Blob(["menor"], { type: "image/jpeg" })),
    );

    const result = await fitPhoto(file);

    expect(result).toMatchObject({ name: "foto.jpg", type: "image/jpeg" });
    expect(draw).toHaveBeenCalledWith(expect.anything(), 0, 0, 4000, 3000);
  });
});
